import { useState, useRef, useEffect } from 'react';
import { ChevronDown, Ellipsis, GripVertical, MinusCircle, Pause, Play, Trash2 } from 'lucide-react';
import { motion, useReducedMotion } from 'motion/react';
import { DndContext, closestCenter, KeyboardSensor, MouseSensor, TouchSensor, useSensor, useSensors } from '@dnd-kit/core';
import { SortableContext, sortableKeyboardCoordinates, verticalListSortingStrategy, useSortable } from '@dnd-kit/sortable';
import { CSS } from '@dnd-kit/utilities';
import Sheet from '../Sheet';
import { pickImageUrl } from '../../utils/media';
import { formatDuration, formatTotalDuration } from '../../utils/format';
import { cleanText } from '../../utils/text';
import './queueSheet.css';

function Entry({song, edit, play, remove, revealed, reveal}) {
  const {attributes,listeners,setNodeRef,transform,transition,isDragging} = useSortable({id:song.id});
  const name = cleanText(song.name);
  const start = useRef(null);
  const gestures = edit ? {} : {onTouchStart:listeners?.onTouchStart,onMouseDown:listeners?.onMouseDown};
  return <li ref={setNodeRef} className={isDragging?'sorting':''}
    style={{transform:CSS.Transform.toString(transform),transition}}>
    {revealed && !edit && <button className="line-remove" aria-label={'Remove '+name} onClick={remove}><Trash2 size={18}/></button>}
    <div className="line-body" data-revealed={revealed && !edit}>
      {edit && <button aria-label={'Remove '+name} onClick={remove}><MinusCircle size={19}/></button>}
      <button className="line-song" {...gestures} onContextMenu={e=>e.preventDefault()}
        onPointerDown={e=>{start.current=[e.clientX,e.clientY]}}
        onPointerCancel={()=>{start.current=null}}
        onPointerUp={e=>{
          if(!start.current || edit || isDragging) return;
          const dx=e.clientX-start.current[0], dy=e.clientY-start.current[1];
          if(Math.abs(dx)>36 && Math.abs(dx)>Math.abs(dy)){
            start.current=null;
            reveal(dx<0?song.id:null);
          }
        }}
        onClick={e=>{
          if(e.detail && !start.current) return;
          if(revealed) reveal(null);
          else play();
        }}>
        <img src={pickImageUrl(song.image)} alt="" loading="lazy" draggable={false}/>
        <span><b>{name}</b><small>{cleanText(song.primaryArtists)}</small></span>
      </button>
      {edit ? <button className="line-grip" {...attributes} {...listeners} aria-label={'Move '+name}><GripVertical size={19}/></button>
        : <time>{song.duration ? formatDuration(song.duration) : '—'}</time>}
    </div>
  </li>;
}

export default function QueueSheet({playlist,currentIndex,currentVideo,isPlaying,onTogglePlay,onPlay,onRemove,onClear,onReorder,close}) {
  const [menu,setMenu] = useState(false);
  const [edit,setEdit] = useState(false);
  const [previous,setPrevious] = useState(false);
  const [revealed,reveal] = useState(null);
  const reduced = useReducedMotion();
  const menuRef = useRef(null);
  const offset = previous ? 0 : currentIndex+1;
  const songs = previous ? playlist.slice(0,currentIndex) : playlist.slice(offset);
  const ids = songs.map(song=>song.id);
  const sensors = useSensors(
    useSensor(MouseSensor,{activationConstraint:edit?{distance:5}:{delay:340,tolerance:7}}),
    useSensor(TouchSensor,{activationConstraint:{delay:edit?100:340,tolerance:7}}),
    useSensor(KeyboardSensor,{coordinateGetter:sortableKeyboardCoordinates})
  );
  useEffect(()=>{
    if(!menu) return;
    const dismiss=e=>{if(!menuRef.current?.contains(e.target))setMenu(false)};
    document.addEventListener('pointerdown',dismiss);
    return ()=>document.removeEventListener('pointerdown',dismiss);
  },[menu]);

  return <Sheet title="Queue" close={close} customHeader>
    <div className="queue-sheet" onKeyDown={e=>{
      if(e.key==='Escape' && (menu || edit)){
        e.preventDefault();
        setMenu(false);
        setEdit(false);
      }
    }}>
      <motion.div className="queue-pull" onPanEnd={(_,info)=>{if(info.offset.y>45) close()}} aria-hidden="true"/>
      <div className="queue-heading">
        <h2>Queue</h2>
        <small>{playlist.length} {playlist.length===1?'track':'tracks'} · {formatTotalDuration(playlist)}</small>
        <div ref={menuRef}>
          <button aria-label="Queue options" aria-expanded={menu} onClick={()=>setMenu(!menu)}><Ellipsis/></button>
          {menu && <div className="queue-menu">
            <button onClick={()=>{setMenu(false);setEdit(!edit);reveal(null)}}>{edit?'Done editing':'Edit queue'}</button>
            <button disabled={playlist.length<2} onClick={()=>{onClear();setMenu(false);setPrevious(false);setEdit(false)}}><Trash2 size={16}/>Clear queue</button>
          </div>}
        </div>
        <button aria-label="Close queue" onClick={close}><ChevronDown/></button>
      </div>
      <div className="queue-current">
        <img src={pickImageUrl(currentVideo.image)} alt=""/>
        <div>
          <em><span aria-hidden="true">{[5,11,7,14,9,5].map((h,i)=><i key={i} style={{height:h,animationDelay:-i*.21+'s',animationPlayState:isPlaying&&!reduced?'running':'paused'}}/>)}</span>{isPlaying?'Now playing':'Paused'}</em>
          <b>{cleanText(currentVideo.name)}</b><small>{cleanText(currentVideo.primaryArtists)}</small>
        </div>
        <button aria-label={isPlaying?'Pause':'Play'} onClick={onTogglePlay}>{isPlaying?<Pause fill="currentColor"/>:<Play fill="currentColor"/>}</button>
      </div>
      <div className="queue-views">
        <button aria-pressed={!previous} onClick={()=>setPrevious(false)}>Up next <span>{playlist.length-currentIndex-1}</span></button>
        {(currentIndex>0 || previous) && <button aria-pressed={previous} onClick={()=>setPrevious(true)}>Earlier</button>}
        <button onClick={()=>{setEdit(!edit);reveal(null)}}>{edit?'Done':'Edit'}</button>
      </div>
      <DndContext sensors={sensors} collisionDetection={closestCenter} onDragStart={()=>reveal(null)}
        onDragEnd={({active,over})=>{
          if(over && active.id!==over.id && ids.includes(active.id) && ids.includes(over.id))
            onReorder(offset+ids.indexOf(active.id),offset+ids.indexOf(over.id));
        }}>
        <SortableContext items={ids} strategy={verticalListSortingStrategy}>
          <ol key={currentVideo.id+previous}>
            {songs.map((song,i)=><Entry key={song.id} song={song} edit={edit} revealed={revealed===song.id} reveal={reveal}
              play={()=>{setPrevious(false);onPlay(song,playlist)}} remove={()=>{reveal(null);onRemove(song.id,i+offset)}}/>)}
            {!songs.length && <li className="queue-empty">{previous?'No earlier tracks':'No more tracks in the queue'}</li>}
          </ol>
        </SortableContext>
      </DndContext>
    </div>
  </Sheet>;
}
