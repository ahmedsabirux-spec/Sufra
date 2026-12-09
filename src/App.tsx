import { useEffect } from 'react'
import { useRoute } from './lib/router.tsx'
import { Layout } from './components/Layout.tsx'
import Landing from './pages/Landing.tsx'
import Explore from './pages/Explore.tsx'
import RequestDetail from './pages/RequestDetail.tsx'
import Contribute from './pages/Contribute.tsx'
import ContributionDetail from './pages/ContributionDetail.tsx'
import OrgDashboard from './pages/OrgDashboard.tsx'
import NewRequest from './pages/NewRequest.tsx'
import DonorDashboard from './pages/DonorDashboard.tsx'
import Impact from './pages/Impact.tsx'
import Demo from './pages/Demo.tsx'
import NotFound from './pages/NotFound.tsx'

const TITLES: Record<string, string> = {
  '': 'Goodness is better when shared',
  explore: 'Iftar meals needed',
  r: 'Meal request',
  c: 'Contribution',
  org: 'Organization dashboard',
  donor: 'My giving',
  impact: 'Impact',
  demo: 'Demo access',
}

export default function App() {
  const route = useRoute()
  const [a, b, c] = route
  useEffect(() => {
    document.title = `Sufra — ${TITLES[a ?? ''] ?? 'Sufra'}`
  }, [a])

  let page
  if (!a) page = <Landing />
  else if (a === 'explore') page = <Explore />
  else if (a === 'r' && b && c === 'give') page = <Contribute key={b} id={b} />
  else if (a === 'r' && b) page = <RequestDetail id={b} />
  else if (a === 'c' && b) page = <ContributionDetail key={b} id={b} isNew={c === 'new'} />
  else if (a === 'org' && b === 'new') page = <NewRequest />
  else if (a === 'org') page = <OrgDashboard />
  else if (a === 'donor') page = <DonorDashboard />
  else if (a === 'impact') page = <Impact />
  else if (a === 'demo') page = <Demo />
  else page = <NotFound />

  return <Layout route={route}>{page}</Layout>
}
