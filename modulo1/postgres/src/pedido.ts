import { pool } from "./database";

export interface Pedido {
  id_pedido: number;
  id_cliente: number;
  id_endereco_entrega: number | null;
  data_pedido: Date;
  status: "pendente" | "entregue" | "cancelado";
}

export interface ItemPedido {
  id_pedido: number;
  id_produto: number;
  quantidade: number;
  preco_unitario: number;
}

export interface CriarPedidoInput {
  id_cliente: number;
  endereco_id?: number;
  itens: Array<{
    id_produto: number;
    quantidade: number;
  }>;
}

export async function adicionarPedido(input: CriarPedidoInput) {
  const connection = await pool.connect();

  try {
    await connection.query('BEGIN')
    const insertResult = await connection.query<{ id_pedido: number }>(
      `INSERT INTO pedido (id_cliente, id_endereco_entrega) VALUES ($1, $2) RETURNING id_pedido`,
      [input.id_cliente, input.endereco_id],
    );

    if (insertResult.rows.length === 0) {
      throw new Error("Não foi possível inserir o pedido");
    }

    const pedido = insertResult.rows[0];

    const promises = input.itens.map(async (item) => {
      const produtoResult = await connection.query<{ preco: number }>(
        `SELECT preco FROM produto WHERE id_produto = $1`,
        [item.id_produto],
      );

      if (produtoResult.rows.length === 0) {
        throw new Error(`Produto ${item.id_produto} não encontrado`);
      }

    // TODO: Realizar esse insert dos itens do pedido em somente um SQL (uma ida ao banco)
      await connection.query(
        `INSERT INTO item_pedido (id_pedido, id_produto, quantidade, preco_unitario) VALUES ($1, $2, $3, $4)`,
        [
          pedido.id_pedido,
          item.id_produto,
          item.quantidade,
          produtoResult.rows[0].preco,
        ],
      );
    });

    await Promise.all(promises);

    await connection.query('COMMIT')

    return pedido.id_pedido;
  } catch (error) {
    await connection.query('ROLLBACK')
    throw error;
  } finally {
    connection.release();
  }
}

// TODO: Fazer a listagem dos pedidos e os seus itens em JSON
