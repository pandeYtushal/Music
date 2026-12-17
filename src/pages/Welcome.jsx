import { Link } from 'react-router-dom';
import { ArrowRight, AudioLines, Compass, Keyboard } from 'lucide-react';
import { motion, useReducedMotion } from 'motion/react';
import useDocumentTitle from '../hooks/useDocumentTitle';

export default function Welcome({onShortcuts}) {
  useDocumentTitle('Welcome');
  const reduced = useReducedMotion();
  return <div className="welcome">
    <header>
      <Link className="welcome-logo" to="/home"><AudioLines/>meld</Link>
      <button onClick={onShortcuts}><Keyboard size={18}/> Shortcuts <kbd>?</kbd></button>
    </header>
    <div className="welcome-body">
      <motion.div className="welcome-copy" initial={reduced?false:{opacity:0,y:10}} animate={{opacity:1,y:0}}>
        <h1>Find your<br/>sound.</h1>
        <p>From Punjabi pop to Tamil film scores. Explore music in 35 languages and build your own playlists.</p>
        <nav>
          <Link to="/home">Open Meld <ArrowRight size={19}/></Link>
          <Link to="/discover"><Compass size={18}/> Discover</Link>
        </nav>
      </motion.div>
      <div className="vinyl" aria-hidden="true">
        <div><AudioLines strokeWidth={2.5}/></div>
      </div>
    </div>
  </div>;
}
