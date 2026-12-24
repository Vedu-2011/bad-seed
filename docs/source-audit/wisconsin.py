"""Counts the plants on the Wisconsin NR 40 list that our data leaves out. Reads the PDF text split into its two columns."""
import re,json
b=json.load(open('public-data/live/bundle.json'))
ent=[e for e in b['entries'] if e['state']=='WI']
key=lambda s:' '.join(re.sub('[−–]','-',s).replace(',','').replace('×','x').split()[:3 if ' x ' in s.replace('×','x')[:25] else 2]).lower()
have={key(e['listed_as']) for e in ent}
L=[x.strip() for x in open(__import__('os').path.expanduser('~/Hackathons/_data/cracklehacks/source-audit/wi-columns.txt'))]
it=[];cat='P'
idx=[i for i,x in enumerate(L) if re.match(r'\d{1,2}\. [A-Z][a-z]',x)]
for j,i in enumerate(idx):
    m=re.match(r'(\d+)\. (.*)',L[i]); body=' '.join([m[2]]+L[i+1:(idx[j+1] if j+1<len(idx) else i+5)])
    it.append((int(m[1]),body))
print(len(it))
miss=[(n,x[:120]) for n,x in it if key(x) not in have]
hv=[(n,x[:60]) for n,x in it if key(x) in have]
print('have',len(hv),'rows',len(ent),'missing',len(miss))
# Torilis japonica: its “A, D - Revised” is cut off by the page's columns
rev=[m for m in miss if re.search(r'\)[^)]{0,3}[ABC]\b',m[1]) or m[1].startswith('Torilis japonica')]; new=[m for m in miss if m not in rev]
print('already on list before 2027:',len(rev));[print(' ',x) for x in rev]
print('new Jan 1 2027:',len(new));print([x[1].split('(')[0].strip() for x in new])
k={key(x) for _,x in it}; print('ours not matched',[e['listed_as'] for e in ent if key(e['listed_as']) not in k])
