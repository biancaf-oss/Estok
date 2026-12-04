const express = require('express');
const router = express.Router();
const bd = require('../conexao');

 // Rota para exibir o formulário de cadastro
 router.get('/novo_produto', async (req, res) => {
     try {
            // Busca todas as categorias para preencher o select
            const resultado = await bd.query('SELECT id_categoria, nome FROM categorias');
            res.render('novo_produto', { categorias: resultado.rows });
     } catch (err) {
         console.error('Erro ao buscar categorias:', err);
         res.status(500).send('Erro no servidor ao buscar os produtos.');
     }
});
//Rota para salvar o produto
router.post('/cadastro', async (req, res) => {
    const { nome, estoque, estoque_minimo, valor, data_vencimento, imagem, id_categoria } = req.body;
    const vencimento = data_vencimento || null; // Se data_vencimento for undefined, atribui null
    console.log();
    try {
        await bd.query('INSERT INTO produtos (nome, estoque, estoque_minimo, valor, data_vencimento, imagem, id_categoria) VALUES ($1, $2, $3, $4, $5, $6, $7)',
            [nome, estoque, estoque_minimo, valor, vencimento, imagem, id_categoria]
        );
        const mensagem = "Produto criado com sucesso!";
        res.redirect(`/produtos/listar?mensagem=${mensagem}`);
    }catch (err) {
        console.error('Erro ao cadastrar produto:', err);
        res.status(500).send('Erro no servidor ao cadastrar produto.');
    }
});
// Rota para listar todos os produtos
router.get('/listar', async (req, res) => {
    try{
        const mensagem = req.query.mensagem;
        const resultado = await bd.query(`SELECT produtos.id_produto, produtos.nome AS nome_produto, produtos.estoque, produtos.estoque_minimo, produtos.valor, TO_CHAR(produtos.data_vencimento, 'DD/MM/YYYY') AS data_vencimento, produtos.imagem, categorias.nome AS nome_categoria FROM produtos JOIN categorias ON produtos.id_categoria = categorias.id_categoria`);
        res.render('produto', { produtos: resultado.rows, mensagem: mensagem });
    } catch (err) {
        console.error(err);
        res.status(500).send('Erro ao listar produtos.');
    }
});
router.post('/pesquisar', async (req, res) => {
    try{
        const { pesquisa } = req.body;
        const resultado = await bd.query(
            `SELECT produtos.id_produto, produtos.nome AS nome_produto, produtos.estoque, produtos.estoque_minimo, produtos.valor, TO_CHAR(produtos.data_vencimento, 'DD/MM/YYYY') AS data_vencimento, produtos.imagem, categorias.nome AS nome_categoria FROM produtos JOIN categorias ON produtos.id_categoria = categorias.id_categoria
            WHERE produtos.nome ILIKE $1`,[`%${pesquisa}%`]
        );
        res.render('produto', {
            produtos: resultado.rows,
            mensagem: ""
        });
    }catch(err){
        console.error(err);
        res.status(500).send('Erro no servidor ao listar produtos')
    };
});
router.get('/alterar/:id_produto', async (req, res) => {
    const { id_produto } = req.params;
    try {
        const produtoResultado = await bd.query(`
            SELECT produtos.id_produto,
            produtos.nome AS nome_produto, produtos.estoque,
            produtos.estoque_minimo, produtos.valor, produtos.imagem,
            produtos.data_vencimento, produtos.id_categoria,
            categorias.nome AS nome_categoria
            FROM produtos
            JOIN categorias ON produtos.id_categoria = categorias.id_categoria
            WHERE produtos.id_produto = $1`, [id_produto]
        );
        const categoriasResultado = await bd.query('SELECT id_categoria, nome FROM categorias');
        if (produtoResultado.rows.length > 0){
            res.render('alterar_produto', {
                produto: produtoResultado.rows[0],
                categorias: categoriasResultado.rows
            });
        }else {
            res.status(404).send('Produto não encontrado');
        }
    }catch(err){
        console.error(err);
        res.status(500).send('Erro ao abrir a página de alteração de produtos.');
    }
});
// rota para gravar as alterações do produto
router.post('/alterar/:id_produto', async(req, res) => {
    const { id_produto } = req.params;
    const { nome_produto, estoque, estoque_minimo, valor, data_vencimento, id_categoria, imagem } = req.body;
    const vencimento = data_vencimento || null;
    try{
        const query = `UPDATE produtos
                        SET nome = $1,
                        estoque = $2,
                        estoque_minimo = $3,
                        valor = $4,
                        data_vencimento = $5,
                        id_categoria = $6,
                        imagem = $7
                        WHERE id_produto = $8`;
        const valores = [nome_produto, estoque, estoque_minimo, valor, vencimento, id_categoria, imagem, id_produto];
        await bd.query(query, valores);
        const mensagem = 'Produto alterado com sucesso!';
        res.redirect(`/produtos/listar?mensagem=${mensagem}`);
    }catch(err){
        console.error(err);
        res.status(500).send('Erro ao alterar produto.');
    }
});
router.post('/excluir/:id_produto', async (req, res) => {
    const { id_produto } = req.params;
    try{
        await bd.query('DELETE FROM  produtos WHERE id_produto = $1', [id_produto]);
        const mensagem = 'Produto excluído com sucesso!'
        res.redirect(`/produtos/listar?mensagem=${mensagem}`);
    }catch(err){
        console.error('Erro ao excluir produto', err);
        res.status(500).send('Erro no servidor ao excluir produto')
    }
});
module.exports = router;