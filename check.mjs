import {readFileSync} from 'node:fs';
import vm from 'node:vm';
import assert from 'node:assert/strict';
const {pitch,report}=vm.runInNewContext(readFileSync(new URL('./site/pitch.js',import.meta.url),'utf8')+';({pitch,report})');
for (const sr of [44100,48000]) {
  assert.equal(pitch(new Float32Array(4096),sr),null);
  for(const hz of [130.81,220,440]) {
    const tone=Float32Array.from({length:4096},(_,i)=>Math.sin(2*Math.PI*i*hz/sr));
    const cents=100*(pitch(tone,sr)-69-12*Math.log2(hz/440));
    assert.ok(Math.abs(cents)<1);
    console.log(sr,hz,cents.toFixed(3),'cents');
  }
}
assert.equal(report([], [60],1)[0], null);
assert.equal(report(Array.from({length:20},(_,i)=>[i/20,60.25]),[60],1)[0].offset,25);
