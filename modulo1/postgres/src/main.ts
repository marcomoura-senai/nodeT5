import { cadastrarCliente } from "./cliente";
import { initDatabase } from "./database";
import { adicionarPedido } from "./pedido";

async function main() {
  await initDatabase();

  const idPedido = await adicionarPedido({
    id_cliente: 10,
    itens: [
      {
        id_produto: 1,
        quantidade: 2,
      },
      {
        id_produto: 2,
        quantidade: 1,
      },
    ],
  });

  console.log(`Produto ${idPedido} criado com sucesso!`)
}

main().catch(console.error);
