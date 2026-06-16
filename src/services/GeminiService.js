import { GoogleGenerativeAI } from "@google/generative-ai";
import { getProducts } from "./SupabaseService";

const genAI = new GoogleGenerativeAI(
  process.env.REACT_APP_GEMINI_API_KEY
);

export async function preguntarGemini(pregunta) {
  try {

    const model = genAI.getGenerativeModel({
      model: "gemini-2.5-flash"
    });

    const productos = await getProducts();

    const resumen = {
      totalProductos: productos.length,

      stockTotal:
        productos.reduce(
          (total,p) => total + (p.stock || 0),
          0
        ),

      valorInventario:
        productos.reduce(
          (total,p) => total + ((p.stock || 0) * (p.price || 0)),
          0
        ),

      productosBajoStock:
        productos
          .filter(p => p.stock <= 5)
          .slice(0,10)
          .map(p => ({
            nombre: p.name,
            stock: p.stock
          }))
    };

    const contexto = `
Eres WISSI AI.

Información del negocio:

${JSON.stringify(resumen,null,2)}

Pregunta:
${pregunta}

Responde en español.
`;

    const result =
      await model.generateContent(contexto);

    return result.response.text();

  } catch(error) {
    console.error(error);
    return "Error al consultar Gemini";
  }
}