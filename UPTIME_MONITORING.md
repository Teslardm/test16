# Uptime Monitoring Setup

Keep your Telegram bot running 24/7 with external uptime monitoring services.

## Available Endpoints

Your bot now has two keep-alive endpoints that don't require authentication:

### 1. `/keep-alive`
Returns detailed status information:
```json
{
  "status": "alive",
  "timestamp": "2025-10-31T18:40:31.332Z",
  "uptime": 35.249858498
}
```

### 2. `/ping`
Returns simple acknowledgment (lighter on resources):
```json
{
  "ok": true
}
```

## Recommended Uptime Services

### UptimeRobot (Free - Recommended)
- **Website**: https://uptimerobot.com
- **Free Plan**: 50 monitors, 5-minute intervals
- **Setup**:
  1. Create a free account
  2. Add New Monitor
  3. Monitor Type: HTTP(s)
  4. URL: `https://your-app-url.com/ping`
  5. Monitoring Interval: 5 minutes

### Cron-Job.org (Free)
- **Website**: https://cron-job.org
- **Free Plan**: Unlimited jobs, 1-minute intervals
- **Setup**:
  1. Create a free account
  2. Create a new cronjob
  3. URL: `https://your-app-url.com/ping`
  4. Execution Schedule: Every 5 minutes

### Better Uptime (Free)
- **Website**: https://betteruptime.com
- **Free Plan**: 10 monitors, 3-minute intervals
- **Setup**:
  1. Create a free account
  2. Create Monitor
  3. URL: `https://your-app-url.com/keep-alive`
  4. Check interval: 3 minutes

## Deployment URLs

### Railway.app
After deploying on Railway, your URL will be:
```
https://your-project-name.up.railway.app/ping
```

### Render.com
After deploying on Render, your URL will be:
```
https://your-service-name.onrender.com/ping
```

## Best Practices

1. **Use `/ping` for uptime checks**: It's lighter and faster than `/keep-alive`
2. **Set interval to 5 minutes**: Prevents excessive requests
3. **Monitor both endpoints**: Set up monitoring for both endpoints as backup
4. **Enable alerts**: Configure email/SMS alerts when the bot goes down
5. **Check uptime percentage**: Aim for 99%+ uptime

## Troubleshooting

### Bot still sleeping (Render free tier)
- Render free tier sleeps after 15 minutes of inactivity
- Use Railway instead for true 24/7 operation
- Or upgrade to Render paid plan ($7/month)

### Uptime monitor failing
- Check if your deployment is running
- Verify the URL is correct
- Check Railway/Render logs for errors

## Example UptimeRobot Setup

```
Monitor Type: HTTP(s)
Friendly Name: Zhoolo Bot
URL: https://your-app.up.railway.app/ping
Monitoring Interval: Every 5 minutes
Monitor Timeout: 30 seconds
Alert Contacts: Your Email
```

This will ping your bot every 5 minutes and keep it alive 24/7! 🚀
