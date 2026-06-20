const { SlashCommandBuilder, EmbedBuilder } = require('discord.js');
const db = require('../database/db');

module.exports = {
    data: new SlashCommandBuilder()
        .setName('task')
        .setDescription('Manage capstone project tasks')
        .addSubcommand(sub => sub.setName('create').setDescription('Create a new task')
            .addStringOption(opt => opt.setName('title').setDescription('Task title').setRequired(true))
            .addUserOption(opt => opt.setName('assignee').setDescription('Who is doing this?').setRequired(true))
            .addStringOption(opt => opt.setName('deadline').setDescription('YYYY-MM-DD').setRequired(false)))
        .addSubcommand(sub => sub.setName('list').setDescription('List all active tasks'))
        .addSubcommand(sub => sub.setName('complete').setDescription('Mark a task as completed')
            .addIntegerOption(opt => opt.setName('id').setDescription('Task ID').setRequired(true))),

    async execute(interaction) {
        const subcommand = interaction.options.getSubcommand();

        if (subcommand === 'create') {
            const title = interaction.options.getString('title');
            const assignee = interaction.options.getUser('assignee');
            const deadline = interaction.options.getString('deadline') || 'No deadline';

            db.prepare(`INSERT OR IGNORE INTO users (discord_id, username) VALUES (?, ?)`).run(assignee.id, assignee.username);
            db.prepare(`INSERT OR IGNORE INTO users (discord_id, username) VALUES (?, ?)`).run(interaction.user.id, interaction.user.username);
            
            const info = db.prepare(`INSERT INTO tasks (title, assigned_to, created_by, deadline) VALUES (?, ?, ?, ?)`).run(title, assignee.id, interaction.user.id, deadline);

            const embed = new EmbedBuilder().setColor('#1A4D2E').setTitle('📝 Yuno Bot: New Task Created')
                .addFields({ name: 'Task ID', value: `${info.lastInsertRowid}`, inline: true }, { name: 'Title', value: title, inline: true }, { name: 'Assigned To', value: `<@${assignee.id}>`, inline: true }, { name: 'Deadline', value: deadline, inline: true });
            await interaction.reply({ embeds: [embed] });
        }

        if (subcommand === 'list') {
            const tasks = db.prepare(`SELECT * FROM tasks WHERE status != 'Completed'`).all();
            if (tasks.length === 0) return interaction.reply('No active tasks! You are all caught up.');

            const embed = new EmbedBuilder().setColor('#1A4D2E').setTitle('📋 Yuno Bot: Active Tasks');
            tasks.forEach(t => embed.addFields({ name: `[ID: ${t.id}] ${t.title}`, value: `Assigned: <@${t.assigned_to}> | Status: ${t.status} | Due: ${t.deadline}` }));
            await interaction.reply({ embeds: [embed] });
        }

        if (subcommand === 'complete') {
            const id = interaction.options.getInteger('id');
            const result = db.prepare(`UPDATE tasks SET status = 'Completed' WHERE id = ?`).run(id);
            if (result.changes === 0) return interaction.reply({ content: 'Task ID not found.', ephemeral: true });
            await interaction.reply(`✅ Task **#${id}** has been marked as completed!`);
        }
    }
};