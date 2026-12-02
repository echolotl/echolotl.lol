<template>
  <div class="privacy-policy">
    <h1>echolotl.lol Privacy Policy</h1>
    <div style="color: var(--text-secondary)">
      Last updated <b>December 1st, 2026</b>
    </div>
    <hr />
    <p>
      Hey! Throughout this privacy policy there will be the use of "I" or "me",
      meaning <b>echolotl</b>, the owner and operator of echolotl.lol. This
      policy explains what information I collect, why I use it, and what you can
      do about it. This policy applies to echolotl.lol and its related services,
      and I'll try to be as transparent as possible. I wrote this for fun, but I
      actually do not collect anything I don't need.
    </p>
    <br />
    <p style="color: var(--text-secondary)">
      No personal data is collected or sold in accordance with the CCPA
      (California Consumer Privacy Act) or similar privacy laws.
    </p>
    <br />
    <p style="color: var(--text-secondary)">
      If you have the technical expertise and wish to verify how exactly your
      data is handled, you can review the
      <a
        href="https://github.com/echolotl/echolotl.lol"
        class="link"
        target="_blank"
        rel="noopener noreferrer"
        >source code and documentation of the site</a
      >.
    </p>

    <h2>Third-Party services that I use</h2>
    <p>
      While not strictly information that I am collecting myself, the services
      that I use to deploy or administrate the site may collect some amount of
      data, so I want to make it clear what exactly I am using.

      <ul>
        <li><b><a href="https://umami.is"
        class="link"
        target="_blank"
        rel="noopener noreferrer">Umami</a></b>: A self-hostable <span style="color: var(--text-secondary)">(it is self-hosted in this case)</span> "anonymous" analytics platform that I use to see what, how, and where pages are being visited. I deploy no tracking events while you use the website, but your IP address, browser user agent, and other identification information about your device is logged in this external server.</li>
        <li><b><a href="https://railway.com"
        class="link"
        target="_blank"
        rel="noopener noreferrer">Railway</a></b>: The deployment platform that I pay to host the services for echolotl.lol. </li>
        <li><b><a href="https://discord.com"
        class="link"
        target="_blank"
        rel="noopener noreferrer">Discord</a></b>: I use Discord for authentication and to create/login to an account. I store your Discord ID, and authentication to retrieve details about your profile in the future, if you choose to login. I also use a webhook to get notifications of new comments, edits, or replies, so your comments may be stored for an indeterminate amount of time, but not publically. </li>
      </ul>
    </p>

    <h2>Information I collect</h2>

    <h3>Comments and other content</h3>
    <p>
      If you post or reply to a comment, I store its text, the content it
      belongs to, its author account ID, and its creation and edit times.
      Comments are public, even if you choose to make your profile anonymous!
      Choosing anonymous mode hides your Discord profile from other visitors,
      but I still retain your actual account details, which you can see even if
      you have chosen anonymous mode. I would hope it's common sense, but please
      do not post private information on some random person's personal website,
      and see the
      <NuxtLink to="/rules" class="link">Site Rules</NuxtLink>
      for more details on the conduct side of things.
    </p>
    <br />
    <p>
      Deleting a comment replaces its text with “[deleted]” on the site so
      replies remain in context, but the original text is not currently erased
      from the database (for auditing or recovery purposes).
    </p>

    <h2>Who receives your information</h2>
    <p>
      I do not disclose information to other parties purposefully. When you make
      it public by posting content, you make it available to everyone who sees
      it or makes a copy of it.
    </p>

    <h2>How long I keep information</h2>
    <ul>
      <li>
        Account information and tokens are kept while your account is active. If
        you delete your account, it is immediately removed from the database.
      </li>
      <li>
        Comments are kept until deleted by you. A deleted comment's text is
        hidden on the site but, as noted above, remains in the database.
        Comments remain associated with the site account ID if you delete your
        account, but your Discord info is removed. Making a new account will
        create a new site account ID even if you use the same Discord account.
      </li>
    </ul>
    <p>
      If you want a comment or something else removed from the database or have
      another deletion request, contact me at
      <a href="mailto:echolotl@echolotl.lol" class="link"
        >echolotl@echolotl.lol</a
      >. I will review the request and make reasonable efforts to fulfill it.
    </p>

    <h2>Security and changes</h2>
    <p>
      While I try to use reasonable safeguards for the information I store,
      there's a reason why I only collect primarily useless data if something
      were to happen.
    </p>
    <br />
    <p>
      I may update this policy as the site or its practices change. I will
      update the date at the top when I do, and you, as a user of the site, are
      responsible for reviewing the policy periodically. I cannot send notice,
      as I do not maintain direct contact information for all users.
    </p>
  </div>
</template>

<style scoped>
.privacy-policy {
  width: 100%;
  max-width: 50em;
  margin: 0 auto;
  min-height: 100vh;
  padding: 0 1rem;
  margin-top: 64px;

  h1 {
    font-size: 2rem;
    margin-bottom: 0.75rem;
  }
}
</style>
