import { motion, useReducedMotion } from 'motion/react';
import useDocumentTitle from '../hooks/useDocumentTitle';

export default function CatalogPage({ title, action, children }) {
  useDocumentTitle(title);
  const reduced = useReducedMotion();
  return (
    <motion.div className="music-page catalog" initial={reduced ? false : { opacity: 0, y: 5 }}
      animate={{ opacity: 1, y: 0 }} transition={{ duration: 0.18 }}>
      <header><h1>{title}</h1>{action}</header>
      {children}
    </motion.div>
  );
}
