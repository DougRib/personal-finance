import { expect, test, type Page } from '@playwright/test';
import { generate } from 'otplib';

const email = 'e2e@teste.dev';
const password = 'senha-ficticia-123';
const shots = process.env.SHOTS_DIR;

const money = (text: string) => new RegExp(`R\\$\\s${text.replace('.', '\\.')}`);
const dialog = (page: Page) => page.getByRole('dialog');
// A aba com alerta tem o aviso no nome: "Contas, 1 atrasada".
const go = (page: Page, section: string) => page.getByRole('link', { name: new RegExp(`^${section}(,|$)`) }).click();
const toast = (page: Page, text: string) => page.getByRole('status').filter({ hasText: text });
const press = (page: Page, name: string) => page.getByRole('button', { name, exact: true }).click();

async function save(page: Page, button = 'Salvar') {
  await dialog(page).getByRole('button', { name: button, exact: true }).click();
  await expect(dialog(page)).toHaveCount(0);
}

/** Junta os erros da página para conferir no final. */
function watchErrors(page: Page) {
  const errors: string[] = [];
  page.on('pageerror', (error) => errors.push(error.message));
  page.on('console', (message) => {
    // As respostas 401 antes do login são esperadas.
    if (message.type() === 'error' && !message.text().includes('401')) errors.push(message.text());
  });
  return errors;
}

/** Cria o acesso e um banco com R$ 3.000,00. */
async function start(page: Page) {
  await page.goto('/');
  await press(page, 'Primeiro uso: criar acesso');
  await page.getByLabel('Como podemos te chamar?').fill('Ana Souza');
  await page.getByLabel('E-mail').fill(email);
  await page.getByLabel('Senha (12 caracteres ou mais)').fill(password);
  await press(page, 'Criar acesso');
  // A apresentação saúda pelo primeiro nome e sai sozinha.
  await expect(page.getByLabel(/Boas-vindas, Ana/)).toBeVisible();
  await expect(page.getByLabel(/Boas-vindas, Ana/)).toHaveCount(0);
  await expect(page.getByRole('heading', { name: 'Olá, Ana' })).toBeVisible();

  await press(page, 'Cadastrar banco');
  await dialog(page).getByLabel('Nome').fill('Nubank');
  await dialog(page).getByLabel('Saldo atual').fill('3.000,00');
  await save(page);
  await expect(toast(page, 'Banco salvo')).toBeVisible();
  await expect(page.getByTestId('free')).toHaveText(money('3.000,00'));
}

test('uso do dia a dia, do cadastro à exportação', async ({ page }) => {
  const errors = watchErrors(page);
  await start(page);

  await press(page, 'Nova conta');
  // Salvar e fechar ficam à vista sem rolar o formulário.
  await expect(dialog(page).getByRole('button', { name: 'Salvar', exact: true })).toBeInViewport();
  await expect(dialog(page).getByRole('button', { name: 'Fechar', exact: true })).toBeInViewport();
  await dialog(page).getByLabel('Nome').fill('Aluguel');
  await dialog(page).getByLabel('Valor').fill('1.200,00');
  await dialog(page).getByLabel('Dia do vencimento').fill('31');
  await dialog(page).getByRole('radio', { name: 'Moradia' }).click();
  await save(page);
  await expect(toast(page, 'Conta salva')).toBeVisible();
  await expect(page.getByTestId('free')).toHaveText(money('1.800,00'));
  if (shots) await page.screenshot({ path: `${shots}/inicio.png`, fullPage: true });

  // Pagar tira do banco e da pendência ao mesmo tempo: a sobra não muda.
  await press(page, 'Pagar Aluguel');
  await save(page, 'Confirmar pagamento');
  await expect(toast(page, 'Pagamento registrado')).toBeVisible();
  await expect(page.getByTestId('free')).toHaveText(money('1.800,00'));

  await go(page, 'Contas');
  await expect(page.getByText(/^Paga em/)).toBeVisible();
  await page.reload();
  await expect(page.getByText(/^Paga em/)).toBeVisible();

  await go(page, 'Bancos');
  await press(page, 'Novo banco');
  await dialog(page).getByLabel('Nome').fill('Inter');
  await save(page);
  await press(page, 'Transferir');
  await dialog(page).getByLabel('Valor').fill('500');
  await save(page, 'Transferir');
  await expect(page.getByRole('button', { name: /Inter.*500,00/ })).toBeVisible();
  await expect(page.getByRole('button', { name: /Nubank.*1\.300,00/ })).toBeVisible();

  await go(page, 'Histórico');
  await press(page, 'Lançar');
  await dialog(page).getByLabel('Valor').fill('45,50');
  await dialog(page).getByLabel('Descrição').fill('Feira da semana');
  await dialog(page).getByRole('radio', { name: 'Mercado' }).click();
  await save(page);
  await expect(page.getByRole('button', { name: /Feira da semana.*45,50/ })).toBeVisible();
  await press(page, 'Lançar');
  await dialog(page).getByLabel('Valor').fill('10');
  await dialog(page).getByLabel('Descrição').fill('Ônibus');
  await dialog(page).getByRole('radio', { name: 'Transporte' }).click();
  await save(page);

  await go(page, 'Contas');
  await press(page, 'Ver pagamento de Aluguel');
  await dialog(page).getByRole('button', { name: 'Desfazer pagamento' }).click();
  await expect(dialog(page)).toHaveCount(0);
  await expect(page.getByRole('button', { name: 'Pagar Aluguel' })).toBeVisible();

  await page.getByRole('button', { name: /^Aluguel/ }).click();
  await dialog(page).getByRole('button', { name: 'Editar ou excluir a conta' }).click();
  await dialog(page).getByLabel('Valor').fill('1.300,00');
  await save(page);
  await expect(page.getByRole('button', { name: /^Aluguel.*1\.300,00/ })).toBeVisible();
  await go(page, 'Início');
  await expect(page.getByTestId('free')).toHaveText(money('1.644,50'));

  // A legenda do gráfico não pode guardar linhas antigas quando as categorias chegam depois.
  await page.route('**/api/categories', async (route) => {
    await new Promise((resolve) => setTimeout(resolve, 1500));
    await route.continue();
  });
  await page.reload();
  await expect(page.getByRole('button', { name: /^Mercado/ })).toBeVisible();
  await expect(page.getByRole('button', { name: /^Sem categoria/ })).toHaveCount(0);
  await page.unroute('**/api/categories');
  if (shots) {
    await page.screenshot({ path: `${shots}/inicio-cheio.png`, fullPage: true });
    await page.setViewportSize({ width: 390, height: 844 });
    await page.screenshot({ path: `${shots}/inicio-celular.png` });
    await press(page, 'Nova conta');
    await expect(dialog(page).getByLabel('Nome')).toBeInViewport();
    await page.screenshot({ path: `${shots}/folha-celular.png` });
    await dialog(page).getByRole('button', { name: 'Cancelar' }).click();
    await page.setViewportSize({ width: 1280, height: 720 });
  }

  await go(page, 'Ajustes');
  await page.getByRole('radio', { name: 'Escura' }).click();
  if (shots) await page.screenshot({ path: `${shots}/ajustes-escuro.png` });
  const download = page.waitForEvent('download');
  await press(page, 'Exportar');
  expect((await download).suggestedFilename()).toMatch(/^mywallet-.*\.json$/);

  await press(page, 'Sair');
  await page.getByLabel('E-mail').fill(email);
  await page.getByLabel('Senha').fill(password);
  await press(page, 'Entrar');
  await expect(page.getByTestId('free')).toBeVisible();

  // Verificação em duas etapas, de ponta a ponta.
  await go(page, 'Ajustes');
  await press(page, 'Ativar');
  // A folha entra animada e começa oculta: innerText não espera e leria vazio.
  await expect(page.getByTestId('totp-secret')).toBeVisible();
  const secret = await page.getByTestId('totp-secret').innerText();
  await dialog(page).getByLabel('Código').fill(await generate({ secret }));
  await dialog(page).getByRole('button', { name: 'Ativar', exact: true }).click();
  await expect(dialog(page).getByText('Guarde estes códigos')).toBeVisible();
  await dialog(page).getByRole('button', { name: 'Fechar' }).click();
  await press(page, 'Sair');
  await page.getByLabel('E-mail').fill(email);
  await page.getByLabel('Senha').fill(password);
  await press(page, 'Entrar');
  // O código da ativação já foi usado; aqui vai o do intervalo seguinte.
  const epoch = Math.floor(Date.now() / 1000) + 30;
  await page.getByLabel('Código do autenticador').fill(await generate({ secret, epoch }));
  await press(page, 'Entrar');
  await expect(page.getByTestId('free')).toBeVisible();

  // Conta que vence hoje: selo na linha, alerta na aba e no início.
  await go(page, 'Contas');
  // O Início também tem um atalho "Nova conta": espera a aba abrir antes de clicar.
  await expect(page.getByRole('heading', { name: 'Contas' })).toBeVisible();
  await press(page, 'Nova conta');
  await dialog(page).getByLabel('Nome').fill('Gás');
  await dialog(page).getByLabel('Valor').fill('10');
  await dialog(page).getByLabel('Dia do vencimento').fill(String(await page.evaluate(() => new Date().getDate())));
  await save(page);
  await expect(page.getByRole('button', { name: /Gás.*Vence hoje/ })).toBeVisible();
  await expect(page.getByRole('link', { name: /^Contas, \d+ / })).toBeVisible();
  await go(page, 'Início');
  await expect(page.getByText(/vencem? em até 3 dias/)).toBeVisible();

  await go(page, 'Ajustes');
  await press(page, 'Excluir tudo');
  await dialog(page).getByLabel('Sua senha').fill(password);
  await dialog(page).getByRole('button', { name: 'Excluir definitivamente' }).click();
  await expect(page.getByText('Entre na sua conta')).toBeVisible();

  expect(errors).toEqual([]);
});

// Roda depois do anterior, que apaga a conta e libera o cadastro de novo.
test('cartão: compra parcelada, pagamento da fatura e sobra', async ({ page }) => {
  const errors = watchErrors(page);
  await start(page);

  await go(page, 'Cartões');
  await press(page, 'Novo cartão');
  await dialog(page).getByLabel('Nome').fill('Roxo');
  await dialog(page).getByLabel('Limite').fill('2.000,00');
  // Fecha dia 1 e vence dia 28: uma compra do mês passado vence neste mês, em qualquer data do teste.
  await dialog(page).getByLabel('Dia do fechamento').fill('1');
  await dialog(page).getByLabel('Dia do vencimento').fill('28');
  await save(page);

  const now = new Date();
  const lastMonth = new Date(now.getFullYear(), now.getMonth(), 0).toLocaleDateString('pt-BR');
  await press(page, 'Nova compra');
  await dialog(page).getByLabel('Valor total').fill('900,00');
  await dialog(page).getByLabel('Descrição').fill('Notebook');
  await dialog(page).getByLabel('Parcelas', { exact: true }).fill('3');
  await dialog(page).getByLabel('Data da compra').fill(lastMonth);
  await expect(dialog(page).getByTestId('invoice-preview')).toContainText(/3x de R\$\s300,00/);
  await save(page);
  await expect(page.getByTestId('invoice-total')).toHaveText(money('300,00'));
  await expect(page.getByText(/900,00 usados de/)).toBeVisible();
  await expect(page.getByRole('button', { name: /Notebook.*Parcela 1 de 3/ })).toBeVisible();
  if (shots) await page.screenshot({ path: `${shots}/cartoes.png`, fullPage: true });

  // Depois de pagar uma fatura fechada, a tela continua nela, com a opção de desfazer.
  await press(page, 'Pagar fatura');
  await save(page, 'Confirmar pagamento');
  await expect(page.getByText(/600,00 usados de/)).toBeVisible();
  await expect(page.getByText('Paga', { exact: true })).toBeVisible();
  await press(page, 'Desfazer pagamento');
  await expect(page.getByText(/900,00 usados de/)).toBeVisible();

  await go(page, 'Início');
  await expect(page.getByTestId('free')).toHaveText(money('2.700,00'));
  if (shots) await page.screenshot({ path: `${shots}/inicio-fatura.png`, fullPage: true });
  await press(page, 'Pagar fatura Roxo');
  await save(page, 'Confirmar pagamento');
  // O dinheiro saiu do banco e a pendência acabou: a sobra é a mesma.
  await expect(page.getByTestId('free')).toHaveText(money('2.700,00'));
  await expect(page.getByRole('button', { name: 'Ver fatura Roxo' })).toBeVisible();

  await go(page, 'Cartões');
  await expect(page.getByText(/600,00 usados de/)).toBeVisible();
  await press(page, 'Próximo mês');
  await expect(page.getByTestId('invoice-total')).toHaveText(money('300,00'));
  await page.getByRole('button', { name: /Notebook/ }).click();
  await dialog(page).getByRole('button', { name: 'Mover para a próxima fatura' }).click();
  // A primeira parcela já está paga: mover deixaria aquela fatura paga a mais.
  await expect(page.getByRole('alert').filter({ hasText: /fatura já paga/ })).toBeVisible();
  await dialog(page).getByRole('button', { name: 'Fechar' }).click();

  await go(page, 'Histórico');
  await expect(page.getByRole('button', { name: /Fatura Roxo.*300,00/ })).toBeVisible();

  // Gasto no cartão pelo lançamento rápido do início.
  await go(page, 'Início');
  await press(page, 'Lançar gasto');
  await dialog(page).getByLabel('Valor').fill('80');
  await dialog(page).getByLabel('Descrição').fill('Farmácia');
  await dialog(page).getByRole('radio', { name: 'Cartão Roxo' }).click();
  await expect(dialog(page).getByTestId('invoice-preview')).toContainText('Entra na fatura de');
  await save(page);

  await go(page, 'Cartões');
  await expect(page.getByText(/680,00 usados de/)).toBeVisible();
  if (shots) {
    await page.setViewportSize({ width: 390, height: 844 });
    await page.screenshot({ path: `${shots}/cartoes-celular.png` });
    await press(page, 'Nova compra');
    await expect(dialog(page).getByLabel('Valor total')).toBeInViewport();
    await page.waitForTimeout(600); // fim da animação da folha
    await page.screenshot({ path: `${shots}/compra-celular.png` });
    await dialog(page).getByRole('button', { name: 'Cancelar' }).click();
    await expect(dialog(page)).toHaveCount(0);
  }

  // Em tela estreita a navegação é a barra com o menu.
  await page.setViewportSize({ width: 390, height: 844 });
  await press(page, 'Menu');
  await dialog(page).getByRole('link', { name: 'Bancos', exact: true }).click();
  await expect(dialog(page)).toHaveCount(0);
  await expect(page.getByRole('heading', { name: 'Bancos' })).toBeVisible();

  // O 409 de mover a parcela paga aparece no console do navegador.
  expect(errors.filter((e) => !e.includes('409'))).toEqual([]);
});
