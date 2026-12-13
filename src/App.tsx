import { FounderManage } from './app/founder.tsx'
import { isFounder } from './lib/founder.ts'
import { useEffect } from 'react'
import { useRoute, navigate } from './lib/router.tsx'
import { useStore } from './lib/store.tsx'
import type { Role } from './lib/types.ts'
import { SiteShell } from './site/SiteShell.tsx'
import Landing from './site/Landing.tsx'
import { ExplorePage, ForOrganizationsPage, HowItWorksPage, ImpactPage, LegalPage, OrganizationsPage, RequestPage, SiteNotFound } from './site/SitePages.tsx'
import DesignSystem from './site/DesignSystem.tsx'
import { AppPage, AppShell, HOME_FOR } from './app/AppShell.tsx'
import Welcome from './app/Welcome.tsx'
import Register from './app/Register.tsx'
import { OrgVolunteers } from './app/volunteers.tsx'
import { DonorExplore, DonorGiving, DonorHome, DonorImpact } from './app/donor.tsx'
import Contribute from './app/Contribute.tsx'
import ContributionPage from './app/ContributionPage.tsx'
import { Distribution, OrgContributions, OrgOverview, OrgRequests, RequestManage } from './app/org.tsx'
import RequestWizard from './app/RequestWizard.tsx'
import { AdminIssues, AdminOverview, AdminVerification, TaskDetail, VolunteerTasks } from './app/roles.tsx'
import { Install, Profile } from './app/Profile.tsx'
import { RequestView } from './components/RequestView.tsx'
import { ImpactView } from './components/ImpactView.tsx'
import { EmptyState, LinkButton } from './components/ui.tsx'
import { href } from './lib/router.tsx'

const TITLES: Record<string, string> = {
  '': 'Goodness is better when shared',
  explore: 'Explore meals',
  r: 'Meal request',
  'how-it-works': 'How it works',
  organizations: 'Organizations',
  impact: 'Our impact',
  'for-organizations': 'For organizations',
  legal: 'Privacy & terms',
  'design-system': 'Design system',
  app: 'App',
}

const GUEST = ['explore', 'r', 'impact']

/** Screens each role may open. Anything else redirects to that role's home. */
const ALLOWED: Record<Role, string[]> = {
  donor: ['home', 'explore', 'r', 'giving', 'c', 'impact', 'profile', 'install'],
  organization: ['overview', 'requests', 'contributions', 'c', 'distribution', 'volunteers', 'impact', 'profile', 'install', 'r'],
  volunteer: ['tasks', 'explore', 'r', 'profile', 'install'],
  admin: ['admin', 'manage', 'verification', 'issues', 'c', 'profile', 'install', 'r', 'impact'],
}

export default function App() {
  const { segments, query } = useRoute()
  const { session, state } = useStore()
  const [a, b, c, d] = segments
  useEffect(() => {
    document.title = `Sufra — ${TITLES[a ?? ''] ?? 'Sufra'}`
  }, [a])

  if (a === 'app') {
    if (b === 'join') return <Register query={query} />
    if (b === 'welcome') return <Welcome query={query} />
    if (!session) {
      // Guests explore live needs, request details and impact inside the app; any action asks them to log in or join.
      if (!b) {
        queueMicrotask(() => navigate('/app/explore', { replace: true }))
        return null
      }
      if (GUEST.includes(b) && !(b === 'r' && d === 'give')) {
        let guestPage
        if (b === 'explore') guestPage = <DonorExplore />
        else if (b === 'r' && c) guestPage = (
          <AppPage title="Meal request" back="/app/explore" wide>
            <RequestView id={c} base="/app" />
          </AppPage>
        )
        else guestPage = (
          <AppPage title="Impact" subtitle="Only meals confirmed with a handover code count as delivered." wide>
            <ImpactView />
          </AppPage>
        )
        return <AppShell section={b}>{guestPage}</AppShell>
      }
      const next = '/' + segments.join('/')
      queueMicrotask(() => navigate(`/app/welcome?next=${encodeURIComponent(next)}`, { replace: true }))
      return null
    }
    if (!b || !ALLOWED[session.role].includes(b)) {
      queueMicrotask(() => navigate(HOME_FOR[session.role], { replace: true }))
      return null
    }
    const role = session.role
    let page
    if (b === 'home') page = <DonorHome />
    else if (b === 'explore') page = <DonorExplore />
    else if (b === 'r' && c && d === 'give') page = role === 'donor' ? <Contribute key={c} id={c} /> : <NotForRole />
    else if (b === 'r' && c) page = (
      <AppPage title="Meal request" back={role === 'organization' ? '/app/requests' : '/app/explore'} wide>
        <RequestView id={c} base="/app" />
      </AppPage>
    )
    else if (b === 'giving') page = <DonorGiving />
    else if (b === 'c' && c) page = <ContributionPage key={c} id={c} isNew={query.get('new') === '1'} />
    else if (b === 'impact') page = role === 'donor' ? <DonorImpact /> : (
      <AppPage title="Distribution progress" wide>
        <ImpactView scope={role === 'organization' ? { orgId: session.actorId } : undefined} />
      </AppPage>
    )
    else if (b === 'overview') page = <OrgOverview />
    else if (b === 'requests' && c === 'new') page = <RequestWizard />
    else if (b === 'requests' && c && d === 'edit') page = <RequestWizard key={c} editId={c} />
    else if (b === 'requests' && c) page = <RequestManage key={c} id={c} />
    else if (b === 'requests') page = <OrgRequests />
    else if (b === 'contributions') page = <OrgContributions query={query} />
    else if (b === 'distribution') page = <Distribution />
    else if (b === 'volunteers') page = <OrgVolunteers />
    else if (b === 'tasks' && c) page = <TaskDetail key={c} id={c} />
    else if (b === 'tasks') page = <VolunteerTasks />
    else if (b === 'admin') page = <AdminOverview />
    else if (b === 'manage') page = isFounder(state, session) ? <FounderManage query={query} /> : <AdminOverview />
    else if (b === 'verification') page = <AdminVerification />
    else if (b === 'issues') page = <AdminIssues />
    else if (b === 'profile') page = <Profile />
    else if (b === 'install') page = <Install />
    return <AppShell section={b}>{page}</AppShell>
  }

  let page
  if (!a) page = <Landing />
  else if (a === 'explore') page = <ExplorePage />
  else if (a === 'r' && b) page = <RequestPage id={b} />
  else if (a === 'how-it-works') page = <HowItWorksPage />
  else if (a === 'organizations') page = <OrganizationsPage />
  else if (a === 'impact') page = <ImpactPage />
  else if (a === 'for-organizations') page = <ForOrganizationsPage />
  else if (a === 'legal') page = <LegalPage />
  else if (a === 'design-system') page = <DesignSystem />
  else page = <SiteNotFound />
  return <SiteShell route={a ?? ''}>{page}</SiteShell>
}

function NotForRole() {
  return (
    <AppPage title="Contribute meals" back="/app">
      <EmptyState art="box" title="Contributing is for donor accounts" action={<LinkButton href={href('/app/welcome?role=donor')}>Switch to a donor account</LinkButton>}>
        You’re signed in with a different role.
      </EmptyState>
    </AppPage>
  )
}
