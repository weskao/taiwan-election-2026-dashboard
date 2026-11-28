import test from 'node:test'
import assert from 'node:assert/strict'
import {metricValue,metricColor} from '../src/domain/mapMetrics.ts'
const row=['測試縣',10,[2,3,1,0],[3,4,1,1],'',0,'',0,0]
const mayor=['甲',1,507,50.7,'乙',0,484,48.4,0]
test('map metrics distinguish vote share, percentage point margin and seat shares',()=>{
 assert.equal(metricValue('mayorRate',row,mayor,2),50.7)
 assert.ok(Math.abs(metricValue('mayorMargin',row,mayor,2)-2.3)<1e-9)
 assert.equal(metricValue('mayorComplete',row,mayor,2),0)
 assert.equal(metricValue('councilConfirmed',row,mayor,3),60)
 assert.equal(metricValue('councilPending',row,mayor,2),40)
 assert.equal(metricValue('councilPending',row,mayor,3),10)
 assert.equal(metricValue('dppShare',row,mayor,2),20)
 assert.equal(metricValue('dppShare',row,mayor,3),30)
 assert.equal(metricValue('councilLargest',row,mayor,3),40)
 assert.equal(metricValue('mayorRate',row,['甲',1,0,0,'乙',0,0,0,0],2),null)
})
test('metric colors have deterministic endpoints, saturation and missing-data color',()=>{
 assert.equal(metricColor(0,100,'#e6ae83'),'#42363a')
 assert.equal(metricColor(100,100,'#e6ae83'),'#e6ae83')
 assert.equal(metricColor(50,30,'#e6ae83'),'#e6ae83')
 assert.equal(metricColor(null,100,'#e6ae83'),'#a69b90')
})
