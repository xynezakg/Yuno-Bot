const cron = require('node-cron');
const db = require('../database/db');

module.exports = (client) => {
    cron.schedule('0 8 * * *', async () => {
        const channelId = process.env.REMINDER_CHANNEL_ID;
        const channel = client.channels.cache.get(channelId);
        if (!channel) return console.error('Reminder channel not found.');

        try {
            const res = await db.query(`
                SELECT *, (TO_DATE(deadline, 'YYYY-MM-DD') - CURRENT_DATE) as days_left 
                FROM tasks 
                WHERE status != 'Completed' AND deadline != 'No deadline'
            `);
            const upcomingTasks = res.rows;
            const alerts = [];

            for (const task of upcomingTasks) {
                if ([7, 3, 1].includes(task.days_left)) {
                    alerts.push(`⏳ **Upcoming:** Task #${task.id} "${task.title}" (Assigned to <@${task.assigned_to}>) is due in **${task.days_left} days**.`);
                } else if (task.days_left === 0) {
                    alerts.push(`🚨 **DUE TODAY:** Task #${task.id} "${task.title}" (Assigned to <@${task.assigned_to}>).`);
                } else if (task.days_left < 0 && task.status !== 'Overdue') {
                    await db.query(`UPDATE tasks SET status = 'Overdue' WHERE id = $1`, [task.id]);
                    alerts.push(`❌ **OVERDUE:** Task #${task.id} "${task.title}" is now officially overdue.`);
                }
            }

            if (alerts.length > 0) {
                channel.send({ content: `🔔 **Daily Yuno Bot Update**\n\n${alerts.join('\n')}` });
            }
        } catch (err) {
            console.error('Error executing cron reminders query:', err);
        }
    });
};