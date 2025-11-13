/**
 * Cron Job Setup for PaySchool Automated Reminders
 *
 * This script sets up a daily cron job to check for invoices that need reminders.
 * Run this script with: node cron-setup.js
 *
 * Or use a service like cron, pm2, or systemd to run it daily.
 */

const cron = require('node-cron')

// Import the automation service
async function runDailyCheck() {
  try {
    console.log('Starting daily reminder check...')

    // Make HTTP request to the automation endpoint
    const response = await fetch('http://localhost:3000/api/automation/check-reminders', {
      method: 'POST',
      headers: {
        'Content-Type': 'application/json',
      },
    })

    const result = await response.json()
    console.log('Daily check completed:', result)
  } catch (error) {
    console.error('Error running daily check:', error)
  }
}

// Schedule to run every day at 8:00 AM
cron.schedule('0 8 * * *', () => {
  console.log('Running scheduled reminder check at:', new Date().toISOString())
  runDailyCheck()
})

console.log('Cron job scheduled to run daily at 8:00 AM')

// Keep the process running
process.on('SIGINT', () => {
  console.log('Stopping cron job...')
  process.exit()
})
