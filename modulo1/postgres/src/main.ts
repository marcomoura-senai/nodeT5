import 'dotenv/config'
import { cadastrarCliente } from "./cliente";
import { initDatabase } from "./database";
import { adicionarPedido, listPedidos } from "./pedido";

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

  console.log(`Produto ${idPedido} criado com sucesso!`);

  const pedidos = await listPedidos();


  pedidos.forEach(p => {
    console.log(`
=====================
Pedido ${p.id_pedido}
=====================
      `)
      p.itens.forEach((ip, i) => {
        console.log(`\t- ${i}:\t${ip.id_produto} - ${ip.nome_produto}__________x${ip.quantidade}... ${ip.preco_unitario}R$`)
      })

      console.log(`TOTAL:........................ ${p.total}\n`)
  })
}

main().catch(console.error);
