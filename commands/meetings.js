const { SlashCommandBuilder, EmbedBuilder } = require('discord.js');
const db = require('../database/db');

module.exports = {
    data: new SlashCommandBuilder()
        .setName('meeting')
        .setDescription('Schedule and manage team meetings')
        .addSubcommand(sub => sub.setName('schedule').setDescription('Schedule a new meeting')
            .addStringOption(opt => opt.setName('date').setDescription('YYYY-MM-DD').setRequired(true))
            .addStringOption(opt => opt.setName('time').setDescription('HH:MM').setRequired(true))
            .addStringOption(opt => opt.setName('agenda').setDescription('Meeting topic').setRequired(true)))
        .addSubcommand(sub => sub.setName('list').setDescription('View upcoming meetings'))
        .addSubcommand(sub => sub.setName('cancel').setDescription('Cancel a meeting')
            .addIntegerOption(opt => opt.setName('id').setDescription('Meeting ID').setRequired(true))),

    async execute(interaction) {
        const subcommand = interaction.options.getSubcommand();

        if (subcommand === 'schedule') {
            const date = interaction.options.getString('date');
            const time = interaction.options.getString('time');
            const agenda = interaction.options.getString('agenda');
            const res = await db.query(`INSERT INTO meetings (date, time, agenda, organizer) VALUES ($1, $2, $3, $4) RETURNING id`, [date, time, agenda, interaction.user.id]);
            const lastInsertRowid = res.rows[0].id;

            const embed = new EmbedBuilder().setColor('#1A4D2E').setTitle('🤝 Yuno Bot: Meeting Scheduled')
                .addFields({ name: 'Meeting ID', value: `${lastInsertRowid}`, inline: true }, { name: 'Date & Time', value: `${date} at ${time}`, inline: true }, { name: 'Organizer', value: `<@${interaction.user.id}>`, inline: true }, { name: 'Agenda', value: agenda });
            await interaction.reply({ content: '@everyone A new team meeting has been scheduled!', embeds: [embed] });
        }

        if (subcommand === 'list') {
            const res = await db.query(`SELECT * FROM meetings ORDER BY date ASC, time ASC`);
            const meetings = res.rows;
            if (meetings.length === 0) return interaction.reply('No upcoming meetings scheduled.');

            const embed = new EmbedBuilder().setColor('#1A4D2E').setTitle('🤝 Yuno Bot: Upcoming Meetings');
            meetings.forEach(m => embed.addFields({ name: `[ID: ${m.id}] ${m.date} at ${m.time}`, value: `Agenda: ${m.agenda} | Organizer: <@${m.organizer}>` }));
            await interaction.reply({ embeds: [embed] });
        }

        if (subcommand === 'cancel') {
            const id = interaction.options.getInteger('id');
            const res = await db.query(`DELETE FROM meetings WHERE id = $1`, [id]);
            if (res.rowCount === 0) return interaction.reply({ content: 'Meeting ID not found.', ephemeral: true });
            await interaction.reply(`✅ Meeting **#${id}** has been canceled.`);
        }
    }
};