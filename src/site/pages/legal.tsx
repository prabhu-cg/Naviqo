import type { ReactNode } from 'react';
import { Link } from 'react-router';
import { SITE } from '../content/site';

function Legal({ title, children }: { title: string; children: ReactNode }) {
  return (
    <article className="band paper">
      <div className="wrap prose">
        <h1>{title}</h1>
        <p className="notice warn">Draft, last updated {SITE.updated}. The operator’s legal name, address and governing law are not filled in, and this text has not had legal review.</p>
        {children}
      </div>
    </article>
  );
}

export const Privacy = () => (
  <Legal title="Privacy Policy">
    <h2>The application</h2>
    <p>Projects you create are stored in your browser’s local storage on your device. Naviqo does not upload them and has no account system or database.</p>
    <p>If you add an image address to a menu, your browser loads that image from the server that hosts it, which can see the request.</p>
    <h2>This website</h2>
    <p>The site uses no analytics, advertising or tracking scripts. The company hosting it may keep standard server logs, such as IP address and browser type, to run and protect the service.</p>
    <h2>Contact form</h2>
    <p>When the form is active, your name, email address, subject and message are sent to a form-handling provider so the message can be delivered. They are used to reply to you. Do not include passwords or sensitive information.</p>
    <h2>AI services</h2>
    <p>No personal or project data is sent to any AI service. If optional AI features are released, this policy will be updated and they will require your consent.</p>
    <h2>Your choices</h2>
    <p>You can delete projects in the app or clear this site’s data in your browser. To ask about a message you sent, use the <Link to="/contact/">contact page</Link>.</p>
  </Legal>
);

export const Terms = () => (
  <Legal title="Terms of Service">
    <h2>Using Naviqo</h2>
    <p>You may use the website and application to plan and preview navigation. Do not use them to break the law, to infringe others’ rights or to disrupt the service.</p>
    <h2>Your content</h2>
    <p>You keep all rights to the content you create. It stays on your device unless you export or send it yourself, and you are responsible for keeping copies.</p>
    <h2>The service</h2>
    <p>Naviqo is provided as it is, without a warranty that it will be uninterrupted or error-free. Suggestions and checks are guidance, not professional, accessibility or legal certification.</p>
    <h2>Liability</h2>
    <p>To the extent the law allows, the operator is not liable for indirect loss or for lost data. Nothing here limits rights that cannot legally be limited.</p>
    <h2>Paid features and changes</h2>
    <p>No paid features are sold today. These terms will be updated before any are, and the date above will change when they do.</p>
  </Legal>
);

export const Cookies = () => (
  <Legal title="Cookie Policy">
    <h2>No cookies</h2>
    <p>Naviqo’s website and application set no cookies, so there is no consent banner.</p>
    <h2>Browser storage</h2>
    <p>The application uses local storage to keep your projects, panel layout and theme choice. The website stores only your theme choice. These stay on your device and are needed for the features you ask for.</p>
    <h2>Removing them</h2>
    <p>Clear this site’s data in your browser settings. This permanently deletes your projects unless you exported them.</p>
  </Legal>
);
