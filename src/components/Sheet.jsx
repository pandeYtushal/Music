import { useEffect, useRef } from 'react';
import { X } from 'lucide-react';
import { motion } from 'motion/react';

export default function Sheet({title, close, children, customHeader=false}) {
  const ref = useRef(null);
  useEffect(()=>{
    const dialog = ref.current;
    dialog.showModal();
    return ()=>dialog.close();
  },[]);
  return <dialog ref={ref} aria-label={title} className="action-sheet" onCancel={close}
    onClick={e=>{if(e.target===ref.current) close()}}>
    <motion.div initial={{y:24,opacity:0}} animate={{y:0,opacity:1}} transition={{duration:.18}}>
      {!customHeader && <header><strong>{title}</strong><button aria-label="Close panel" onClick={close}><X size={20}/></button></header>}
      {children}
    </motion.div>
  </dialog>;
}
