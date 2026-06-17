import { useCallback, useState } from 'react';
import AppHeader from './components/AppHeader';
import AppFooter from './components/AppFooter';
import PerlerWorkbench from './components/PerlerWorkbench';
import DonationLayer from './components/DonationLayer';
import GroupLayer from './components/GroupLayer';
import AnnouncementBanner from './components/AnnouncementBanner';
import UpdateNotice from './components/UpdateNotice';

export default function App() {
  const [donationOpen, setDonationOpen] = useState(false);
  const [groupOpen, setGroupOpen] = useState(false);
  const [updateOpen, setUpdateOpen] = useState(() => {
    try {
      return localStorage.getItem('pinhaodouUpdateNoticeDismissed') !== '1';
    } catch {
      return true;
    }
  });

  const openDonation = useCallback(() => setDonationOpen(true), []);

  return (
    <div className="pinhd-shell">
      <AnnouncementBanner />
      <AppHeader onDonate={openDonation} onGroup={() => setGroupOpen(true)} />
      <PerlerWorkbench onAfterExport={openDonation} />
      <AppFooter />
      <DonationLayer open={donationOpen} onClose={() => setDonationOpen(false)} />
      <GroupLayer open={groupOpen} onClose={() => setGroupOpen(false)} />
      <UpdateNotice
        open={updateOpen}
        onClose={(skip) => {
          if (skip) {
            try {
              localStorage.setItem('pinhaodouUpdateNoticeDismissed', '1');
            } catch {
              /* ignore */
            }
          }
          setUpdateOpen(false);
        }}
      />
    </div>
  );
}
