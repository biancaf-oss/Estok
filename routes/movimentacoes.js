const express = require('express');
const router = express.Router();
const bd = require('../conexao');

router.get('/listar', async (req, res) => {
    try {
        const mensagem = req.query.mensagem;
        const query = `
        SELECT movimentacoes.id_movimentacao,
               movimentacoes.tipo_movimentacao,
               movimentacoes.data_movimentacao,
               movimentacoes.quantidade,
               movimentacoes.novo_estoque,
               movimentacoes.descricao,
               produtos.nome AS nome_produto,
               usuarios.nome AS nome_usuario
        FROM movimentacoes
        JOIN produtos ON movimentacoes.id_produto = produtos.id_produto
        JOIN usuarios ON movimentacoes.id_usuario = usuarios.id_usuario
        ORDER BY movimentacoes.data_movimentacao DESC`;
        const resultado = await bd.query(query);
        res.render('movimentacao', {
           movimentacoes: resultado.rows,
           mensagem: mensagem
        });
    } catch(err){
        console.error(err);
        res.status(500).send('Erro ao listar movimentações');
    }
});

router.get('/nova_movimentacao', async (req, res) => {
    try {
        const produtos = await bd.query('SELECT id_produto, nome FROM produtos');
        const usuarios = await bd.query('SELECT id_usuario, usuario AS nome_usuario FROM usuarios');
        res.render('nova_movimentacao', {produtos: produtos.rows,usuarios: usuarios.rows
});
    } catch (err) {
        console.error(err);
        res.status(500).send('Erro ao carregar página de cadastro de movimentação');
    }
});

router.post('/cadastro', async (req, res) => {
    const { tipo_movimentacao, data_movimentacao, quantidade, descricao, id_produto, id_usuario } = req.body;
    try {
        if (!tipo_movimentacao || !data_movimentacao || !quantidade || !descricao || !id_produto || !id_usuario) {
            return res.status(400).send('Por favor preencha todos os campos obrigatórios.');
        }
        const produto = await bd.query('SELECT estoque FROM produtos WHERE id_produto = $1', [id_produto]);
        const estoqueAtual = Number(produto.rows[0].estoque);
        const qtd = Number(quantidade);
       let novoEstoque;

if (tipo_movimentacao === 'Entrada') {
    novoEstoque = estoqueAtual + qtd;
} else {
    novoEstoque = estoqueAtual - qtd;
}   
        if(novoEstoque < 0){
            return res.status(400).send('Estoque insuficiente');
        }
        await bd.query('UPDATE produtos SET estoque = $1 WHERE id_produto = $2', [novoEstoque, id_produto]);
        const query = `INSERT INTO movimentacoes (tipo_movimentacao, data_movimentacao, quantidade, descricao, id_produto, id_usuario, novo_estoque) VALUES ($1, $2, $3, $4, $5, $6, $7)`;
        const valores = [tipo_movimentacao, data_movimentacao, quantidade, descricao || null, id_produto, id_usuario, novoEstoque];
        await bd.query(query, valores);
        const mensagem = 'Movimentação cadastra com sucesso!';
        res.redirect(`/movimentacoes/listar?mensagem=${mensagem}`)
    } catch (err) {
        console.error('Erro ao cadastrar movimentação:', err);
        res.status(500).send('Erro no servidor ao cadastrar movimentação.');
    }
});

router.get('/listar_estoque', async (req, res) => {
    try {
        const query = `
            SELECT id_produto, nome, estoque 
            FROM produtos
            ORDER BY nome ASC;
        `;

        const resultado = await bd.query(query);

        if (resultado.rows.length > 0) {
            res.render('estoque', {
                produtos: resultado.rows,
                mensagem: ''
            });
        } else {
            res.render('estoque', {
                produtos: [],
                mensagem: 'Nenhum produto encontrado.'
            });
        }

    } catch (err) {
        console.error('Erro ao listar estoque de produtos:', err);
        res.status(500).send('Erro no servidor ao listar estoque');
    }
});
router.post('/pesquisar', async (req, res) => {
    try{
        const { pesquisa } = req.body;
        const query = `SELECT movimentacoes.id_movimentacao,
                              movimentacoes.tipo_movimentacao,
                              movimentacoes.data_movimentacao,
                              movimentacoes.quantidade,
                              movimentacoes.novo_estoque,
                              movimentacoes.descricao,
                              produtos.nome AS nome_produto,
                              usuarios.nome AS nome_usuario
                        FROM movimentacoes
                        JOIN produtos ON movimentacoes.id_produto = produtos.id_produto
                        JOIN usuarios ON movimentacoes.id_usuario = usuarios.id_usuario
                        WHERE produtos.nome ILIKE $1
                        OR movimentacoes.descricao ILIKE $1
                        ORDER BY movimentacoes.data_movimentacao DESC`;
        const valores = [`%${pesquisa}%`];
        const resultado = await bd.query(query, valores);
        res.render('movimentacao', {
            movimentacoes: resultado.rows,
            mensagem: ""
        });
    }catch(err){
        console.error(err);
        res.status(500).send('Erro ao pesquisar movimentações')
    }
});
router.post('/pesquisar_estoque', async (req, res) => {
    try {
        const { pesquisa } = req.body;

        const query = `
            SELECT id_produto, nome, estoque
            FROM produtos
            WHERE nome ILIKE $1
            ORDER BY nome ASC;
        `;

        const valores = [`%${pesquisa}%`];

        const resultado = await bd.query(query, valores);

        res.render('estoque', {
            produtos: resultado.rows,
            mensagem: ''
        });

    } catch (err) {
        console.error(err);
        res.status(500).send('Erro ao pesquisar estoque');
    }
});

module.exports = router;