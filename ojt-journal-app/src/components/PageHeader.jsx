import { useLocation } from 'react-router-dom';
import {
  UserRound,
  Building2,
  BriefcaseBusiness,
  NotebookPen,
  Clock3,
  ClipboardList,
  Sparkles,
  Image,
  Star,
  BarChart3,
  Award,
  MessageSquare,
  Layers,
} from 'lucide-react';

const pageMeta = {
  '/profile': { icon: UserRound, section: 'Workspace' },
  '/company': { icon: Building2, section: 'Workspace' },
  '/supervisor': { icon: BriefcaseBusiness, section: 'Workspace' },
  '/journal': { icon: NotebookPen, section: 'OJT Records' },
  '/attendance': { icon: Clock3, section: 'OJT Records' },
  '/weekly': { icon: ClipboardList, section: 'OJT Records' },
  '/reflections': { icon: Sparkles, section: 'OJT Records' },
  '/photos': { icon: Image, section: 'OJT Records' },
  '/evaluation': { icon: Star, section: 'Assessment' },
  '/reports': { icon: BarChart3, section: 'Assessment' },
  '/certificate': { icon: Award, section: 'Assessment' },
  '/corrections': { icon: MessageSquare, section: 'Assessment' },
};

export default function PageHeader({ title, subtitle, children }) {
  const location = useLocation();
  const meta = pageMeta[location.pathname] || { icon: Layers, section: 'OJT Journal' };
  const Icon = meta.icon;

  return (
    <div className="page-header">
      <div className="page-heading">
        <span className="page-icon">
          <Icon size={20} strokeWidth={1.8} />
        </span>
        <div className="page-heading-copy">
          <span className="page-eyebrow">{meta.section}</span>
          <h1>{title}</h1>
          {subtitle && <p>{subtitle}</p>}
        </div>
      </div>
      {children && <div className="page-actions">{children}</div>}
    </div>
  );
}
