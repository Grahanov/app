module.exports = {
  apps: [
    {
      name: 'rems-backend',
      script: './server.js',
      cwd: '/var/www/northbandungtrail.com/app/backend',
      instances: 'max',
      exec_mode: 'cluster',
      autorestart: true,
      watch: false,
      max_memory_restart: '1G',
      env: {
        NODE_ENV: 'production',
        PORT: 5001
      },
      error_file: '/var/log/rems/backend-error.log',
      out_file: '/var/log/rems/backend-out.log',
      merge_logs: true,
      log_date_format: 'YYYY-MM-DD HH:mm:ss Z'
    }
  ]
}
