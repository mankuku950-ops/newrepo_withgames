import json,math
from mathutils import Vector
from mathutils.bvhtree import BVHTree
d=json.load(open('/tmp/quest-geo.json'))
tree=BVHTree.FromPolygons(d['vertices'],d['faces'],all_triangles=True)
directions=[]
for i in range(48):
 y=math.sqrt((i+.5)/48)
 r=math.sqrt(1-y*y)
 directions.append(Vector((r*math.cos(i*2.4),y,r*math.sin(i*2.4))))
ao=bytearray()
for p in d['vertices'][d['ground']:d['ground']+50625]:
 origin=Vector(p);origin.y+=.045
 shade=0
 if abs(p[0])<49 and abs(p[2])<49:
  for direction in directions:
   distance=tree.ray_cast(origin,direction,5)[3]
   if distance!=None:shade+=1-distance/5
 ao.append(round(255*(1-.81*shade/48)))
print(len(ao),min(ao),sum(v<255 for v in ao))
open('dist/client/assets/ground.ao','wb').write(ao)
