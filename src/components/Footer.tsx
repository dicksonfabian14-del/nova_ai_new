import { isAdminEmail } from '../types/nova';
import type { ActiveRoute, WorkspaceUser } from '../types/nova';
import { useNovaTheme } from '../context/ThemeContext';

interface FooterProps {
  onNavigate: (route: ActiveRoute) => void;
  workspaceUser: WorkspaceUser | null;
}

export function Footer({ onNavigate, workspaceUser }: FooterProps) {
  const theme = useNovaTheme('milky-way');
  return (
    <footer
      className="mt-auto border-t bg-[#050811]/90 backdrop-blur-md transition-colors duration-700"
      style={{ borderColor: theme.cardBorder }}
    >
      <div
        className="mx-auto flex max-w-[1440px] flex-col items-start justify-between gap-4 px-4 py-6 text-xs sm:flex-row sm:items-center sm:px-6 lg:px-8"
        style={{ color: theme.secondaryText }}
      >
        <div>
          <span className="font-display font-bold" style={{ color: theme.primaryText }}>
            NOVA AI
          </span>
          <span className="mx-2 text-white/20" aria-hidden="true">
            ·
          </span>
          <span>Dark Futuristic Cognitive Operating System</span>
        </div>

        <div className="flex flex-wrap items-center gap-5 font-medium">
          <button
            type="button"
            onClick={() => onNavigate('home')}
            className="transition-colors hover:text-[#F3F7FF]"
          >
            Command Center
          </button>
          <button
            type="button"
            onClick={() => onNavigate('settings')}
            className="transition-colors hover:text-[#F3F7FF]"
          >
            Settings
          </button>
          <button
            type="button"
            onClick={() => onNavigate('billing')}
            className="transition-colors hover:text-[#F3F7FF]"
          >
            Subscription &amp; Billing
          </button>
          <button
            type="button"
            onClick={() => onNavigate('help')}
            className="transition-colors hover:text-[#F3F7FF]"
          >
            Help &amp; Support
          </button>
          {isAdminEmail(workspaceUser?.email) && (
            <button
              type="button"
              onClick={() => onNavigate('admin')}
              className="transition-colors hover:text-[#F3F7FF]"
            >
              Admin Console
            </button>
          )}
        </div>
      </div>
    </footer>
  );
}
