window.SITE = {
  nome: "Clínica Harmonic",

  whatsapp: {
    numero: "5531983536531", // só dígitos, com 55 e DDD
    mensagem: "Olá! Quero agendar uma avaliação.",
  },

  // O site não tem formulário: todo contato vai pelo WhatsApp.

  frames: {
    foco: [0.675, 0.675], // onde está o rosto no quadro, no início e no fim (0 a 1, na largura)
    posicao: 0.675, // em que ponto da tela o rosto fica: à direita, longe do texto
    focoCelular: [0.5, 0.5], // quadros verticais: rosto no centro, texto abaixo do queixo
    total: 160, // valor impresso pelo fatiar_frames.sh
    desktop: "assets/frames/desktop/f_{n}.webp",
    mobile: "assets/frames/mobile/f_{n}.webp",
  },
};