module.exports = {
  apps: [{
    name: 'inspire',
    script: 'node_modules/.bin/next',
    args: 'start',
    cwd: '/var/www/inspire',
    env: {
      PORT: 3001,
      NODE_ENV: 'production'
    },
    max_memory_restart: '500M',
    instances: 1,
    autorestart: true,
    watch: false
  }]
};
