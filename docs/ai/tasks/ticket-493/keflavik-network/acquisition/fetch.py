import urllib.request, urllib.parse, json, hashlib, time, sys
from pathlib import Path
base=Path(__file__).resolve().parent
mode=sys.argv[1]
params={'service':'WFS','version':'1.0.0','request':'GetFeature','typeName':'gis:faerdferlar2017_1','srsName':'EPSG:3057','outputFormat':'application/json','maxFeatures':'2000','cql_filter':"NAKVAEMNIFERLIS=-1 AND BBOX(SHAPE,350000,396000,365000,408000,'EPSG:3057')"} if mode=='bounded-native' else {'service':'WFS','version':'1.0.0','request':'GetCapabilities'}
if mode=='schema-vegakerfi':params={'service':'WFS','version':'1.0.0','request':'DescribeFeatureType','typeName':'gis:vegakerfi_ist120_2024_1'}
if mode=='junction-roads':params={'service':'WFS','version':'1.0.0','request':'GetFeature','typeName':'gis:vegakerfi_ist120_2024_1','srsName':'EPSG:3057','outputFormat':'application/json','bbox':'355500,399500,359500,403500,EPSG:3057','maxFeatures':'2000'}
if mode=='schema-umferdin':params={'service':'WFS','version':'1.0.0','request':'DescribeFeatureType','typeName':'gis:umferdinferlar2022_1'}
if mode=='schema-sgs':params={'service':'WFS','version':'1.0.0','request':'DescribeFeatureType','typeName':'gis:sgs_vegir'}
if mode=='junction-sgs':params={'service':'WFS','version':'1.0.0','request':'GetFeature','typeName':'gis:sgs_vegir','srsName':'EPSG:3057','outputFormat':'application/json','bbox':'355500,399500,359500,403500,EPSG:3057','maxFeatures':'2000'}
if mode=='junction-umferdin':params={'service':'WFS','version':'1.0.0','request':'GetFeature','typeName':'gis:umferdinferlar2022_1','srsName':'EPSG:3057','outputFormat':'application/json','maxFeatures':'2000','cql_filter':"NAKVAEMNIFERLIS=-1 AND BBOX(SHAPE,355500,399500,359500,403500,'EPSG:3057')"}
url='https://gagnaveita.vegagerdin.is/geoserver/gis/ows?'+urllib.parse.urlencode(params)
raw=base/(mode+('.json' if mode in ['bounded-native','junction-roads','junction-sgs','junction-umferdin'] else '.xml'))
if raw.exists():raise RuntimeError('Refusing to overwrite retained response')
start=time.monotonic()
with urllib.request.urlopen(urllib.request.Request(url,headers={'User-Agent':'WinterRoute-scoped-data-check/1.0'}),timeout=20) as response:
 body=response.read(8*1024*1024+1)
 if len(body)>8*1024*1024:raise RuntimeError('Response exceeds scoped 8MiB cap')
 status=response.status
raw.write_bytes(body)
meta={'url':url,'status':status,'bytes':len(body),'sha256':hashlib.sha256(body).hexdigest(),'elapsedSeconds':time.monotonic()-start,'scope':'Owner-authorized Keflavik connection data only; no routing permission inferred'}
base.joinpath(mode+'-request.json').write_text(json.dumps(meta,indent=2)+'\n',encoding='utf8')
print(json.dumps(meta))
if mode=='bounded-native':
 data=json.loads(body);print('features',len(data.get('features',[])),'matched',data.get('totalFeatures'))
