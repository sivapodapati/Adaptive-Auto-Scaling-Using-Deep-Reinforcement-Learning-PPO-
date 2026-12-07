import { Link } from 'react-router-dom';
import EmptyState from '../components/EmptyState';
import PageHeader from '../components/PageHeader';
import Panel from '../components/Panel';

export default function NotFound() {
  return (
    <>
      <PageHeader title="Page not found" />
      <Panel>
        <EmptyState
          icon="search"
          title="This page doesn’t exist"
          description="The link may be out of date. Use the sidebar or go back to the overview."
        />
        <div className="flex justify-center pb-6">
          <Link to="/" className="rounded-lg bg-accent-blue px-4 py-2 text-sm font-semibold text-white transition-colors hover:bg-accent-blue/85">
            Back to Overview
          </Link>
        </div>
      </Panel>
    </>
  );
}
