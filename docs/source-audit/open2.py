import json,os,re,glob
H=os.path.expanduser('~/Hackathons')
b=json.load(open(H+'/_worktrees/cracklehacks--ck7/public-data/live/bundle.json'))
E=b['entries']; name={t['usda_symbol']:t for t in b['taxa']}; S=H+'/_data/cracklehacks/source-audit/'
meta={m['url']:m['key'] for m in (json.load(open(p)) for p in glob.glob(S+'raw/*.json'))}
raw={u:open(S+'text/'+k+'.txt').read() for u,k in meta.items()}
lig=lambda s:re.sub('ffi|ffl|ff|fi|fl','f',s)
print('## token check of rows not found loosely (genus and epithet both somewhere, letter drops allowed)')
G={}
for e in E: G.setdefault((e['state'],e['list_name']),[]).append(e)
K=lambda s:re.sub('[^a-z0-9]','',s.lower())
for i,(k,rows) in enumerate(sorted(G.items()),1):
    if i in (19,46,64,78): continue
    out=[]
    for e in rows:
        t=raw[e['source_url']]; kt=K(t); 
        if K(e['listed_as']) in kt: continue
        w=[x for x in re.findall('[A-Za-z]{3,}',e['listed_as'])]
        two=re.findall(r'[A-Z][a-z]+ (?:x |× ?)?[a-z]{3,}',e['listed_as']) or [e['listed_as']]
        low=t.lower()
        ok=any(all((p in low) or (lig(p) in low) or (re.sub('ffi|ffl|ff|fi|fl','',p) in low and re.search('ff|fi|fl',p)) for p in re.findall('[a-z]{3,}',x.lower())) for x in two)
        if not ok: out.append((e['usda_symbol'],e['listed_as'][:60]))
    if out: print(i,k[0],k[1][:40],len(out),out[:12])
print('## Phragmites in sources')
for e in E:
    if e['usda_symbol']=='PHAU7':
        t=raw[e['source_url']]; m=[re.sub(r'\s+',' ',t[max(0,x.start()-70):x.end()+90]) for x in re.finditer('hragmit|ommon reed',t)][:2]
        print(e['state'],e['list_name'][:30],'>>',' || '.join(m)[:330])
print('## infraspecific printed, species in data, no variety_only')
for e in E:
    a=name[e['usda_symbol']]['accepted_name']
    if re.search(r'\b(ssp|subsp|spp|var)\.? ?[a-z]{4,}|subspecies|variety ',e['listed_as']) and not re.search(r'subsp|var\.',a) and not e.get('variety_only'):
        print(e['state'],e['legal_effect'],e['usda_symbol'],a,'<<',e['listed_as'][:110],'|',(e.get('limits') or [''])[0][:80])
print('## WI limits/dates')
r=[e for e in E if e['state']=='WI']; print(len(r),sum(bool(e.get('limits')) for e in r)); print([(e['usda_symbol'],e['limits'][0][:90]) for e in r if e.get('limits')][:14])
