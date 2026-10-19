// Import with `import * as Sentry from "@sentry/node"` if you are using ESM

import * as Sentry from "@sentry/node";

Sentry.init({

  dsn: "https://2c05dd6b6773be2ed76e70260619d812@o4512080168943616.ingest.us.sentry.io/4512080175235072",

  integrations: [

    Sentry.mongooseIntegration()

  ],

  dataCollection: {

    // To disable sending user data and HTTP bodies, uncomment the lines below. For more info visit:

    // https://docs.sentry.io/platforms/javascript/guides/node/configuration/options/#dataCollection

    // userInfo: false,

    // httpBodies: [],

  },

});