import json,os,re
H=os.path.expanduser('~/Hackathons')
b=json.load(open(H+'/_worktrees/cracklehacks--ck7/public-data/live/bundle.json'))
E=b['entries']; T=H+'/_data/cracklehacks/source-audit/text/'
n=lambda s:re.sub('[^a-z]','',s.lower())
fed=n(open(T+'f7258edb5196.txt').read())
print('## by-reference rows vs federal list')
for st,key in(('GA','ce3f3e46c0ec'),('NC','fae74e8bb6dd'),('PA','dbb5ba2fee7a'),('VT','da807fb88dc5')):
    pg=n(open(T+key+'.txt').read())
    rows=[e for e in E if e['state']==st and e['legal_effect']!='advisory' and key and n(' '.join(e['listed_as'].split()[:2])) not in pg]
    miss=[]
    for e in rows:
        m=re.findall(r'[A-Z][a-z]+ (?:x |×)?[a-z.]+',e['listed_as'])
        c=[n(x.replace('spp.','').replace('sp.','')) for x in m] or [n(e['listed_as'])]
        if not any(x in fed for x in c): miss.append((e['usda_symbol'],e['listed_as'],e['list_name'][:40]))
    print(st,'not on page',len(rows),'not in federal',len(miss),miss[:12])
print('US rows',sum(e['state']=='US' for e in E))
print('## sample names in federal')
for x in ['Senecio inaequidens','Lycium ferocissimum','Salvinia biloba','Euphorbia terracina','Aeginetia','Mikania micrantha','Galega officinalis','Orobanche','Prosopis reptans','Prosopis ruscifolia','Setaria pumila','Sparganium erectum','Alectra','Moraea pallida','Prosopis campestris','Opuntia aurantiaca']: print(x,n(x) in fed)
def show(t,f):
    print('##',t)
    for e in E:
        if f(e): print(e['state'],e['usda_symbol'],e['legal_effect'],e['list_name'][:45],'|',e['listed_as'][:90],'|',e.get('limits'),'|',e.get('variety_only'))
show('IA odd',lambda e:e['state']=='IA' and ('Diervilla' in e['listed_as'] or 'Senna' in e['listed_as']))
show('MI',lambda e:e['state']=='MI' and re.search('Berberis thun|Pyrus call|Rhamnus|Frangula|Thlasp',e['listed_as']))
show('Phrag',lambda e:e['usda_symbol'].startswith('PHAU'))
show('except',lambda e:re.search(r'except|exempt|other than|excluding',e['listed_as'],re.I) and not e.get('limits'))
show('MO rosa',lambda e:e['state']=='MO' and 'Rosa' in e['listed_as'])
show('CO/WV',lambda e:e['state']=='WV' and 'Sarrac' in e['listed_as'])
show('WI 2027',lambda e:e['state']=='WI' and e['usda_symbol'] in('PYCA80','BETH','ROMU','GLTR'))
for s,q in(('MN','sale'),('TX','sale')):
    print('##Q',s,{(e.get('sale_quote'),e.get('sale_quote_where')) for e in E if e['state']==s and e.get('sale_quote')})
