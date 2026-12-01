// Ergänzt die app.json. Der Dev-Build (Profil „development“ in eas.json) bekommt einen eigenen Namen
// und Paketnamen. So kann er parallel zur Preview-App auf dem Handy installiert sein.
module.exports = ({ config }) => {
  if (process.env.APP_VARIANT !== 'development') return config;
  return {
    ...config,
    name: 'Lithen! Dev',
    android: {
      ...config.android,
      package: 'app.listen.hoerbuch.dev',
    },
  };
};
