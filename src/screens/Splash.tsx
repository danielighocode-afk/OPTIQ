import { ArrowRight, BookOpen, Eye, GraduationCap, Trophy } from 'lucide-react';
import { art } from '../art';
import Waves from '../components/Waves';

interface Props {
  onStart: () => void;
  onSignIn: () => void;
}

export default function Splash({ onStart, onSignIn }: Props) {
  return (
    <div className='sp'>
      <header className='sp-head'>
        <img className='sp-logo' src={art('splash-logo')} alt='OPTIQ' />
        <Waves />
      </header>
      <div className='sp-body'>
        <div className='sp-art' aria-hidden='true'>
          <span className='sp-eye'>
            <Eye size={58} strokeWidth={1.6} />
          </span>
          <span className='sp-b b1'><BookOpen size={22} /></span>
          <span className='sp-b b2'><Trophy size={22} /></span>
          <span className='sp-b b3'><GraduationCap size={22} /></span>
        </div>
        <h1 className='sp-title'>
          Your Complete
          <br />
          Optometry Learning Hub
        </h1>
        <p className='sp-sub'>Learn &bull; Practice &bull; Excel</p>
        <div className='sp-actions'>
          <button className='btn btn-coral btn-lg' onClick={onStart}>
            Get Started <ArrowRight size={18} />
          </button>
          <button className='link-btn under' onClick={onSignIn}>
            I Already Have an Account
          </button>
        </div>
      </div>
    </div>
  );
}
