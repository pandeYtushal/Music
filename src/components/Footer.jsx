import {FiArrowUp} from 'react-icons/fi';

export default function Footer() {
  return <footer className="mx-[4%] border-t border-border py-5 flex items-center justify-between text-secondary text-xs">
    <span>© {new Date().getFullYear()} MeldMusic</span>
    <button className="flex gap-2 items-center hover:text-accent" onClick={()=>window.scrollTo({top:0,behavior:'smooth'})}>Back to top <FiArrowUp/></button>
  </footer>;
}
