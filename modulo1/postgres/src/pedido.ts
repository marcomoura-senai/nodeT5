import { pool } from "./database";

type StatusPedido = "pendente" | "entregue" | "cancelado";
export interface Pedido {
  id_pedido: number;
  id_cliente: number;
  id_endereco_entrega: number | null;
  data_pedido: Date;
  status: StatusPedido;
}

export interface ItemPedido {
  id_pedido: number;
  id_produto: number;
  nome_produto: string;
  quantidade: number;
  preco_unitario: string;
}

export interface CriarPedidoInput {
  id_cliente: number;
  endereco_id?: number;
  itens: Array<{
    id_produto: number;
    quantidade: number;
  }>;
}

class BaseError extends Error {
  constructor(message: string, code: string) {
    super(message);
  }
}

export async function adicionarPedido(input: CriarPedidoInput) {
  const connection = await pool.connect();

  try {
    await connection.query("BEGIN");
    const insertResult = await connection.query<{ id_pedido: number }>(
      `INSERT INTO pedido (id_cliente, id_endereco_entrega) VALUES ($1, $2) RETURNING id_pedido`,
      [input.id_cliente, input.endereco_id],
    );

    if (insertResult.rows.length === 0) {
      throw new BaseError("Não foi possível inserir o pedido", "404");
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

    await connection.query("COMMIT");

    return pedido.id_pedido;
  } catch (error) {
    await connection.query("ROLLBACK");
    console.error(error)
  } finally {
    connection.release();
  }
}

interface PedidoQueryResult {
  id_pedido: number;
  id_cliente: number;
  id_endereco_entrega: number | null;
  data_pedido: Date;
  status: StatusPedido;
  id_produto: number;
  quantidade: number;
  preco_unitario: string;
  nome_produto: string;
}

interface PedidoSummary extends Pedido {
  itens: ItemPedido[];
  total: number;
}

export async function listPedidos(): Promise<PedidoSummary[]> {
  const result = await pool.query<PedidoQueryResult>(
    `
    SELECT p.*, ip.*, pr.nome AS nome_produto FROM pedido p 
    JOIN item_pedido ip ON ip.id_pedido = p.id_pedido
    JOIN produto pr ON pr.id_produto = ip.id_produto 
    `,
  );

  const pedidosGrouped = result.rows.reduce(
    (acc, value) => {
      const pedido = acc[value.id_pedido];

      if (!pedido) {
        acc[value.id_pedido] = {
          data_pedido: value.data_pedido,
          id_cliente: value.id_cliente,
          id_endereco_entrega: value.id_endereco_entrega,
          id_pedido: value.id_pedido,
          status: value.status,
          itens: [
            {
              id_pedido: value.id_pedido,
              id_produto: value.id_produto,
              preco_unitario: value.preco_unitario,
              quantidade: value.quantidade,
              nome_produto: value.nome_produto,
            },
          ],
          total: Number(value.preco_unitario) * value.quantidade,
        };

        return acc;
      }

      pedido.total += Number(value.preco_unitario) * value.quantidade;
      pedido.itens.push({
        id_pedido: value.id_pedido,
        id_produto: value.id_produto,
        preco_unitario: value.preco_unitario,
        quantidade: value.quantidade,
        nome_produto: value.nome_produto,
      });

      return acc;
    },
    {} as Record<number, PedidoSummary>,
  );

  return Object.values(pedidosGrouped);
}
