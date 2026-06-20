const { SlashCommandBuilder, EmbedBuilder } = require('discord.js');
const db = require('../database/db');

module.exports = {
    data: new SlashCommandBuilder()
        .setName('note')
        .setDescription('Manage meeting notes and decisions')
        .addSubcommand(sub => sub.setName('add').setDescription('Add notes to a specific meeting')
            .addIntegerOption(opt => opt.setName('meeting_id').setDescription('Meeting ID').setRequired(true))
            .addStringOption(opt => opt.setName('content').setDescription('The notes or decisions made').setRequired(true)))
        .addSubcommand(sub => sub.setName('list').setDescription('View all notes for a specific meeting')
            .addIntegerOption(opt => opt.setName('meeting_id').setDescription('Meeting ID').setRequired(true))),

    async execute(interaction) {
        const subcommand = interaction.options.getSubcommand();

        if (subcommand === 'add') {
            const meetingId = interaction.options.getInteger('meeting_id');
            const content = interaction.options.getString('content');

            const meeting = db.prepare(`SELECT * FROM meetings WHERE id = ?`).get(meetingId);
            if (!meeting) return interaction.reply({ content: `Meeting #${meetingId} does not exist.`, ephemeral: true });

            const info = db.prepare(`INSERT INTO notes (meeting_id, author, content) VALUES (?, ?, ?)`).run(meetingId, interaction.user.id, content);

            const embed = new EmbedBuilder().setColor('#1A4D2E').setTitle('📝 Yuno Bot: Note Saved')
                .addFields({ name: 'Note ID', value: `${info.lastInsertRowid}`, inline: true }, { name: 'Meeting ID', value: `${meetingId}`, inline: true }, { name: 'Author', value: `<@${interaction.user.id}>`, inline: true }, { name: 'Content', value: content });
            await interaction.reply({ embeds: [embed] });
        }

        if (subcommand === 'list') {
            const meetingId = interaction.options.getInteger('meeting_id');
            const notes = db.prepare(`SELECT * FROM notes WHERE meeting_id = ? ORDER BY created_at ASC`).all(meetingId);
            
            if (notes.length === 0) return interaction.reply('No notes found for this meeting.');

            const embed = new EmbedBuilder().setColor('#1A4D2E').setTitle(`📝 Yuno Bot: Notes for Meeting #${meetingId}`);
            notes.forEach(n => embed.addFields({ name: `[Note ID: ${n.id}] Logged by <@${n.author}>`, value: n.content }));
            await interaction.reply({ embeds: [embed] });
        }
    }
};