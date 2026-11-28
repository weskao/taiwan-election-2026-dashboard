import test from 'node:test'
import assert from 'node:assert/strict'
import {placeCountyCard} from '../src/domain/countyCardPosition.ts'
const intersects=(a,b)=>a.x<b.x+b.width&&a.x+a.width>b.x&&a.y<b.y+b.height&&a.y+a.height>b.y
test('pinned card fits the map without overlapping county or label when space exists',()=>{
 const bounds={x:0,y:0,width:800,height:640}
 for(const county of [{x:180,y:230,width:45,height:60},{x:680,y:10,width:50,height:50},{x:380,y:10,width:60,height:100},{x:330,y:500,width:120,height:130}]){
  const card=placeCountyCard(bounds,county)
  assert.ok(card)
  assert.equal(intersects(card,county),false)
  assert.ok(card.x>=8&&card.y>=8&&card.x+card.width<=792&&card.y+card.height<=632)
  assert.deepEqual(placeCountyCard(bounds,county),card)
 }
})
test('narrow side gutters favor a free vertical region rather than covering the county',()=>{
 const card=placeCountyCard({x:0,y:0,width:520,height:600},{x:185,y:30,width:150,height:90})
 assert.ok(card)
 assert.ok(card.y>=132)
})
test('unusable map space falls back to a sheet rather than covering the selected county',()=>{
 assert.equal(placeCountyCard({x:0,y:0,width:320,height:280},{x:40,y:30,width:240,height:220}),null)
})
