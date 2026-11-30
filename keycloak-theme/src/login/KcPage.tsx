import { lazy, Suspense } from 'react';
import DefaultPage from 'keycloakify/login/DefaultPage';
import Template from 'keycloakify/login/Template';
import { LoginScreen } from '../../../client/src/login/LoginScreen';
import type { KcContext } from './KcContext';
import { useI18n } from './i18n';
import { kcPageProps } from './kcPageProps';
import '../../../client/src/styles.css';
import './theme.css';

const UserProfileFormFields = lazy(() => import('keycloakify/login/UserProfileFormFields'));

/** The themed pages render the RuneCrawl login screen; the rest keep Keycloak's own pages (default CSS). */
export default function KcPage({ kcContext }: { kcContext: KcContext }) {
  const props = kcPageProps(kcContext);
  if (props) return <LoginScreen {...props} />;
  return <Fallback kcContext={kcContext} />;
}

function Fallback({ kcContext }: { kcContext: KcContext }) {
  const { i18n } = useI18n({ kcContext });
  return (
    <Suspense>
      <DefaultPage kcContext={kcContext} i18n={i18n} classes={{}} Template={Template} doUseDefaultCss={true} UserProfileFormFields={UserProfileFormFields} doMakeUserConfirmPassword={true} />
    </Suspense>
  );
}
