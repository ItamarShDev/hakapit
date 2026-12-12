import Footer from "~/layouts/footer";
import Header from "~/layouts/header";

import type { PodcastName } from "~/features/podcast/podcasts";

export function MainLayout({ children, podcast }: { children: React.ReactNode; podcast?: PodcastName }) {
  return (
    <div className="site">
      <a className="skip-link" href="#main-content">
        דילוג לתוכן
      </a>
      <Header podcast={podcast} />
      <main id="main-content" className="main-content" tabIndex={-1}>
        {children}
      </main>
      <Footer />
    </div>
  );
}
