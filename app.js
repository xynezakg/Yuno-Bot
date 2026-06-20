require('dotenv').config();
const { Client, GatewayIntentBits, Collection, Events } = require('discord.js');
const fs = require('fs');
const path = require('path');
const express = require('express');

// Create the discord client
const client = new Client({
    intents: [
        GatewayIntentBits.Guilds
    ]
});

// Load commands
client.commands = new Collection();
const commandFiles = fs.readdirSync(path.join(__dirname, 'commands')).filter(file => file.endsWith('.js'));

for (const file of commandFiles) {
    const command = require(path.join(__dirname, 'commands', file));
    if ('data' in command && 'execute' in command) {
        client.commands.set(command.data.name, command);
    } else {
        console.warn(`[WARNING] The command at ./commands/${file} is missing a required "data" or "execute" property.`);
    }
}

// Log when client is ready
client.once(Events.ClientReady, c => {
    console.log(`Ready! Logged in as ${c.user.tag}`);
    
    // Initialize cron jobs after client is ready
    try {
        const cronInit = require('./utils/cron.js');
        cronInit(client);
        console.log('Cron reminders initialized.');
    } catch (err) {
        console.error('Failed to initialize cron reminders:', err);
    }
});

// Handle commands
client.on(Events.InteractionCreate, async interaction => {
    if (!interaction.isChatInputCommand()) return;

    const command = client.commands.get(interaction.commandName);
    if (!command) {
        console.error(`No command matching ${interaction.commandName} was found.`);
        return;
    }

    try {
        await command.execute(interaction);
    } catch (error) {
        console.error(error);
        if (interaction.replied || interaction.deferred) {
            await interaction.followUp({ content: 'There was an error while executing this command!', ephemeral: true });
        } else {
            await interaction.reply({ content: 'There was an error while executing this command!', ephemeral: true });
        }
    }
});

// Start a dummy Express web server to keep Render (and other hosting environments) happy
const app = express();
const PORT = process.env.PORT || 3000;

app.get('/', (req, res) => {
    res.send('Yuno Bot is alive and running!');
});

app.listen(PORT, () => {
    console.log(`Dummy web server listening on port ${PORT} for Render/health checks.`);
});

// Login the bot
client.login(process.env.DISCORD_TOKEN);
