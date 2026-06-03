const {
  Client,
  GatewayIntentBits,
  SlashCommandBuilder,
  Routes,
  REST,
  ModalBuilder,
  TextInputBuilder,
  TextInputStyle,
  ActionRowBuilder,
  Events,
  ButtonBuilder,
  ButtonStyle
} = require('discord.js');

const client = new Client({
  intents: [GatewayIntentBits.Guilds]
});

// 🔑 ENV (Render später)
const TOKEN = process.env.TOKEN;
const CLIENT_ID = process.env.CLIENT_ID;
const GUILD_ID = process.env.GUILD_ID;
const DISPATCH_CHANNEL_ID = process.env.DISPATCH_CHANNEL_ID;

// 🚕 Bot Start
client.once('ready', async () => {
  console.log(`Bot online als ${client.user.tag}`);

  const commands = [
    new SlashCommandBuilder()
      .setName('taxi')
      .setDescription('🚕 Taxi bestellen')
      .toJSON()
  ];

  const rest = new REST({ version: '10' }).setToken(TOKEN);

  await rest.put(
    Routes.applicationGuildCommands(CLIENT_ID, GUILD_ID),
    { body: commands }
  );

  console.log('Slash Command registriert');
});

// 💰 Preis
function calculatePrice(km, waitMinutes) {
  let price = km * 500;
  if (waitMinutes > 5) price += waitMinutes * 200;
  return price;
}

// 🚕 Interactions
client.on(Events.InteractionCreate, async (interaction) => {

  // TAXI COMMAND
  if (interaction.isChatInputCommand() && interaction.commandName === 'taxi') {

    const modal = new ModalBuilder()
      .setCustomId('taxiModal')
      .setTitle('🚕 Weißwurst Express');

    const pickup = new TextInputBuilder()
      .setCustomId('pickup')
      .setLabel('Abholort')
      .setStyle(TextInputStyle.Short)
      .setRequired(true);

    const destination = new TextInputBuilder()
      .setCustomId('destination')
      .setLabel('Ziel')
      .setStyle(TextInputStyle.Short)
      .setRequired(true);

    modal.addComponents(
      new ActionRowBuilder().addComponents(pickup),
      new ActionRowBuilder().addComponents(destination)
    );

    await interaction.showModal(modal);
  }

  // MODAL
  if (interaction.isModalSubmit() && interaction.customId === 'taxiModal') {

    const pickup = interaction.fields.getTextInputValue('pickup');
    const destination = interaction.fields.getTextInputValue('destination');

    const km = 3;
    const waitMinutes = 6;
    const price = calculatePrice(km, waitMinutes);

    const accept = new ButtonBuilder()
      .setCustomId('acceptTaxi')
      .setLabel('🚕 Fahrt annehmen')
      .setStyle(ButtonStyle.Success);

    const row = new ActionRowBuilder().addComponents(accept);

    const channel = await client.channels.fetch(DISPATCH_CHANNEL_ID);

    await channel.send({
      content:
        `🚕 **Neue Taxi-Anfrage!**\n\n` +
        `📍 Abholung: ${pickup}\n` +
        `🎯 Ziel: ${destination}\n\n` +
        `📏 ${km} km\n` +
        `⏱️ ${waitMinutes} min\n` +
        `💰 ${price}€`,
      components: [row]
    });

    await interaction.reply({
      content: '🚕 Anfrage im Auftragsboard!',
      ephemeral: true
    });
  }

  // ACCEPT BUTTON
  if (interaction.isButton() && interaction.customId === 'acceptTaxi') {
    await interaction.reply({
      content: `🚕 Fahrt übernommen von ${interaction.user.username}!`
    });
  }
});

client.login(TOKEN);