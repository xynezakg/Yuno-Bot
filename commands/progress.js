const { SlashCommandBuilder, EmbedBuilder } = require('discord.js');
const db = require('../database/db');

module.exports = {
    data: new SlashCommandBuilder().setName('progress').setDescription('View project progress and statistics'),
    async execute(interaction) {
        const totalRes = await db.query(`SELECT COUNT(*) as count FROM tasks`);
        const total = parseInt(totalRes.rows[0].count, 10);
        
        const completedRes = await db.query(`SELECT COUNT(*) as count FROM tasks WHERE status = 'Completed'`);
        const completed = parseInt(completedRes.rows[0].count, 10);
        
        const percentage = total === 0 ? 0 : Math.round((completed / total) * 100);
        const filledBars = Math.round((percentage / 100) * 10);
        const progressBar = '█'.repeat(filledBars) + '░'.repeat(10 - filledBars);

        const embed = new EmbedBuilder().setColor('#1A4D2E').setTitle('🚀 Yuno Bot: Project Progress')
            .setDescription(`Tasks Completed: ${completed}/${total}\nProgress: ${percentage}%\n\n**${progressBar}**`)
            .addFields({ name: 'Total Tasks', value: `${total}`, inline: true }, { name: 'Completed', value: `${completed}`, inline: true }, { name: 'Pending', value: `${total - completed}`, inline: true });

        await interaction.reply({ embeds: [embed] });
    }
};