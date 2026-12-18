import {fadeLevels} from '../src/utils/audioEffects.js';
import test from 'node:test';
import assert from 'node:assert/strict';
import axios from 'axios';
import {rankTracks,taste} from '../src/utils/radio.js';
import {searchSongs} from '../src/api/saavn.js';

const data=new Map();
globalThis.window={localStorage:{
  setItem:(k,v)=>data.set(k,v),getItem:k=>data.get(k)??null,removeItem:k=>data.delete(k)
}};
const {usePlayerStore}=await import('../src/store/usePlayerStore.js');
const {createTracker}=await import('../src/store/listening.js');
const get=usePlayerStore.getState;
const song=i=>({id:'t'+i,name:'Song '+i,primaryArtists:'Artist '+i,language:'tamil',duration:180,downloadUrl:'https://example.com/'+i+'.mp3'});
const songs=Array.from({length:116},(_,i)=>song(i));
const profile={sessions:[],hidden:[],languages:[],favorites:[]};

test('queue retains selected item beyond 100 and moving a previous song keeps Next correct',()=>{
  get().setCurrentVideo(songs[100],songs);
  assert.equal(get().currentIndex,100);
  get().playNext();
  assert.equal(get().currentVideo.id,'t101');
  get().playNextInQueue(songs[0]);
  get().playNext();
  assert.equal(get().currentVideo.id,'t0');
  get().setCurrentVideo(songs[1],[]);
  assert.equal(get().playlist[0].id,'t1');
});
test('history, favorites and playlists reload beyond old limits',async()=>{
  for(const s of songs) get().setCurrentVideo(s,[s]);
  for(const s of songs.slice(0,51)) get().toggleFavorite(s);
  for(let i=0;i<31;i++) get().createPlaylist('Mix '+i);
  const id=get().playlists[30].id;
  for(const s of songs) get().addToPlaylist(id,s);
  await usePlayerStore.persist.rehydrate();
  assert.equal(get().favorites.length,51);
  assert.equal(get().playlists[30].songs.length,116);
  assert.equal(get().recentlyPlayed.length,100);
  assert.ok(get().recentlyPlayed.every(s=>s.playedAt>0));
});
test('seeking does not inflate seconds; errors are not skips',()=>{
  const events=[];
  const t=createTracker(event=>events.push(event));
  for(const n of [0,1,2,120,121]) t.progress(song(1),n);
  t.finish('next');
  assert.equal(events.at(-1).seconds,3);
  assert.equal(events.at(-1).outcome,'skip');
  for(const n of [0,1,2]) t.progress(song(2),n);
  t.finish('error');
  assert.equal(events.at(-1).outcome,'error');
});
test('six familiar, three related, one discovery with sufficiently diverse candidates',()=>{
  const tracks=rankTracks([songs.slice(0,6),songs.slice(6,9),songs.slice(9,14)],{...profile,favorites:songs.slice(0,6)},10);
  assert.equal(tracks.length,10);
  assert.equal(tracks.filter(x=>x.reason.startsWith('From')).length,6);
  assert.equal(tracks.filter(x=>x.reason.startsWith('A new')).length,1);
});
test('bilingual choices, hidden songs, duplicate versions and skip penalties',()=>{
  const p={...profile,languages:['English','Tamil'],sessions:[{...song(2),outcome:'skip',seconds:5}],hidden:['t1']};
  assert.deepEqual(taste(p).choices,['english','tamil']);
  const copy={...song(0),id:'copy',duration:181};
  const tracks=rankTracks([[song(2),song(1),song(0),copy,song(3)]],p);
  assert.deepEqual(tracks.map(s=>s.id),['t0','t3','t2']);
});
test('empty fast mirror loses to a playable result',async t=>{
  let calls=0;
  t.mock.method(axios,'get',async()=>({data:{data:{results:++calls===1?[]:[{id:'x'},song(1)]}}}));
  assert.equal((await searchSongs('test mirror'))[0].id,'t1');
  assert.equal(calls,2);
});
test('aborting one search leaves other callers independent',async t=>{
  t.mock.method(axios,'get',async()=>({data:[song(2)]}));
  const controller=new AbortController();
  const pending=searchSongs('cancel',{signal:controller.signal});
  const other=searchSongs('cancel');
  controller.abort();
  await assert.rejects(pending,{name:'AbortError'});
  assert.equal((await other)[0].id,'t2');
});
test('crossfade respects mute and volume throughout the transition',()=>{
  assert.deepEqual(fadeLevels(4,4,.8),[.8,0]);
  assert.deepEqual(fadeLevels(2,4,.8),[.4,.4]);
  assert.deepEqual(fadeLevels(0,4,.8),[0,.8]);
  assert.deepEqual(fadeLevels(2,4,0),[0,0]);
});
