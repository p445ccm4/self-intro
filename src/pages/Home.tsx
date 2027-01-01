import { KeynoteDeck } from '../components/KeynoteDeck';
import { usePageViewTelemetry } from '../hooks/useSectionTelemetry';

export const Home = () => {
  usePageViewTelemetry('home');

  return <KeynoteDeck />;
};
