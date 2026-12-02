# Kidzy Insight on Netlify

Upload the extracted contents to a private Git repository. The repository root should contain package.json, netlify.toml, netlify/ and public/. Import the repository as a Netlify project and set the variables before the first production deploy if the setup screen allows it. Netlify must install the dependencies and bundle the two functions. The manual static file drop only publishes the web files.

Set these variables in Netlify for production with Functions scope, or All scopes:

| Variable | Value |
| --- | --- |
| INSIGHT_URL | https://script.google.com/macros/s/AKfycbxNWk7aeXwbYH4STtrMrDNlRiGDK5tth_D_pTVYdSrZ2pcUFwZqBbaDLiPy2M2ryRGpiA/exec |
| VAPID_PUBLIC_KEY | Public key from the existing matched VAPID pair |
| VAPID_PRIVATE_KEY | Private key from the same pair |
| VAPID_SUBJECT | The existing mailto: contact value |
| PUSH_SETUP_KEY | The existing setup key, or a new strong random value entered on the iPhone |
| PUSH_BILL_KEY | The existing bill key, or a different strong random value also entered in Counter |
| KIDZY_COUNTER_URL | Optional. The existing Counter Apps Script /exec URL for the TV page |

If the VAPID pair is unavailable, generate a new matched pair with the web-push CLI. Keep private values in Netlify and Apps Script properties.

After publishing, open the production Insight address in Safari and add it to the iPhone Home Screen. Launch the icon, tap the menu at top right, enter the setup key, and allow bill notifications.

In Counter Apps Script Project Settings, update KIDZY_BILL_PUSH_URL to https://YOUR-SITE.netlify.app/.netlify/functions/bill-push and make sure KIDZY_BILL_PUSH_KEY matches PUSH_BILL_KEY. The existing Counter script reads these properties when it saves a bill. Put Insight in the background and check delivery from the next new bill.

The optional TV page is at /tv.html. The direct Apps Script timer can remain in use to avoid Netlify polling charges.
Notification setup updated.
