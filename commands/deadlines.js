const { SlashCommandBuilder, EmbedBuilder } = require('discord.js');
const db = require('../database/db');

module.exports = {
    data: new SlashCommandBuilder()
        .setName('deadline')
        .setDescription('Manage project-wide deadlines')
        .addSubcommand(sub => sub.setName('create').setDescription('Add a new project deadline')
            .addStringOption(opt => opt.setName('title').setDescription('Deadline title').setRequired(true))
            .addStringOption(opt => opt.setName('due_date').setDescription('YYYY-MM-DD').setRequired(true))
            .addStringOption(opt => opt.setName('description').setDescription('Details about the deadline').setRequired(false)))
        .addSubcommand(sub => sub.setName('list').setDescription('View all upcoming deadlines'))
        .addSubcommand(sub => sub.setName('remove').setDescription('Delete a deadline')
            .addIntegerOption(opt => opt.setName('id').setDescription('Deadline ID').setRequired(true))),

    async execute(interaction) {
        const subcommand = interaction.options.getSubcommand();

        if (subcommand === 'create') {
            const title = interaction.options.getString('title');
            const dueDate = interaction.options.getString('due_date');
            const description = interaction.options.getString('description') || 'No description provided.';
            const res = await db.query(`INSERT INTO deadlines (title, description, due_date) VALUES ($1, $2, $3) RETURNING id`, [title, description, dueDate]);
            const lastInsertRowid = res.rows[0].id;

            const embed = new EmbedBuilder().setColor('#1A4D2E').setTitle('📅 Yuno Bot: Deadline Added')
                .addFields({ name: 'ID', value: `${lastInsertRowid}`, inline: true }, { name: 'Title', value: title, inline: true }, { name: 'Due Date', value: dueDate, inline: true }, { name: 'Description', value: description });
            await interaction.reply({ embeds: [embed] });
        }

        if (subcommand === 'list') {
            const res = await db.query(`SELECT * FROM deadlines ORDER BY due_date ASC`);
            const deadlines = res.rows;
            if (deadlines.length === 0) return interaction.reply('No upcoming deadlines!');

            const embed = new EmbedBuilder().setColor('#1A4D2E').setTitle('📅 Yuno Bot: Project Deadlines');
            deadlines.forEach(d => embed.addFields({ name: `[ID: ${d.id}] ${d.title}`, value: `Due: ${d.due_date}\n${d.description}` }));
            await interaction.reply({ embeds: [embed] });
        }

        if (subcommand === 'remove') {
            const id = interaction.options.getInteger('id');
            const res = await db.query(`DELETE FROM deadlines WHERE id = $1`, [id]);
            if (res.rowCount === 0) return interaction.reply({ content: 'Deadline ID not found.', ephemeral: true });
            await interaction.reply(`✅ Deadline **#${id}** has been removed.`);
        }
    }
};