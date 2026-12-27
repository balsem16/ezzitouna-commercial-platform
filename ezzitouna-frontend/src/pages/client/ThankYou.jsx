import { Link, useLocation } from "react-router-dom";
import api from "../../api/axios";
import "./ThankYou.css";
import { exportOrderPdf } from "../../utils/pdf";


function ThankYou() {


    const location = useLocation();

    // Si la page est rafraîchie, on relit la dernière confirmation
    const state = location.state || (() => {
        try {
            return JSON.parse(sessionStorage.getItem("ezzitouna_last_order"));
        } catch {
            return null;
        }
    })();





    const getImageUrl=(image)=>{


        if(!image){

            return "/images/product-placeholder.jpg";

        }


        return `${api.defaults.baseURL}/products/images/${image}`;

    };








    if(!state){


        return(


            <div className="thank-page">


                <div className="container py-5 text-center">


                    <div className="thank-empty">


                        <h2>
                            Aucune commande trouvée.
                        </h2>


                        <Link

                            to="/home"

                            className="btn btn-success mt-4"

                        >

                            Retour à l'accueil

                        </Link>


                    </div>


                </div>


            </div>


        );


    }








return(



<div className="thank-page">


<div className="container py-5">





<div className="thank-card">





<div className="success-icon">

✓

</div>





<h1>

Merci pour votre commande !

</h1>





<p className="thank-message">

Votre commande a été enregistrée avec succès.

</p>





<div className="order-number">


Référence de commande

<strong>

{state.reference || `#${state.orderNumber}`}

</strong>


</div>


<p className="track-hint">

Conservez cette référence : avec votre numéro de téléphone, elle vous permet de{" "}

<Link
to={`/suivi-commande?ref=${encodeURIComponent(state.reference || "")}`}
>
suivre votre commande
</Link>.

Nous vous appellerons pour confirmer la livraison.

</p>







<hr/>









<div className="row g-4">








{/* CLIENT */}



<div className="col-lg-5">


<div className="info-box">


<h3>

Informations client

</h3>



<p>

<strong>
Nom :
</strong>

{" "}

{state.customer.nom}

</p>




<p>

<strong>
Prénom :
</strong>

{" "}

{state.customer.prenom}

</p>





<p>

<strong>
Téléphone :
</strong>

{" "}

{state.customer.telephone}

</p>





<p>

<strong>
Email :
</strong>

{" "}

{state.customer.email}

</p>





<p>

<strong>
Adresse :
</strong>

{" "}

{state.customer.adresseLivraison}
{state.customer.ville ? `, ${state.customer.ville}` : ""}

</p>




</div>


</div>









{/* PRODUITS */}



<div className="col-lg-7">


<div className="info-box">


<h3>

Produits commandés

</h3>





{

state.products.map(product=>(



<div

key={product.id}

className="thank-product"

>





<img

src={getImageUrl(product.image)}

alt={product.name}

/>






<div className="product-text">


<h5>

{product.name}

</h5>


<p>

Quantité :
{product.quantity}

</p>


</div>





<strong>

{

(
product.price *
product.quantity

)
.toFixed(3)

}

 DT


</strong>





</div>



))


}







</div>


</div>





</div>









<div className="payment-summary">



<div>


<span>
Sous-total
</span>


<strong>

{
Number(state.subtotal || 0).toFixed(3)
}

 DT

</strong>


</div>






{state.discount > 0 && (
<div>
<span>Remise{state.couponCode ? ` (${state.couponCode})` : ""}</span>
<strong>-{Number(state.discount).toFixed(3)} DT</strong>
</div>
)}

<div>


<span>
Livraison
</span>


<strong>

{
Number(state.shipping || 0).toFixed(3)
}

 DT

</strong>


</div>







<hr/>






<div className="final-total">


<span>
Total
</span>


<strong>

{
Number(state.total || 0).toFixed(3)
}

 DT

</strong>


</div>





</div>









<div className="thank-actions">

<button
type="button"
className="btn btn-outline-success"
onClick={() => exportOrderPdf({
    reference: state.reference,
    id: state.orderNumber,
    ...(state.customer || {}),
    dateCommande: state.date || new Date().toISOString(),
    status: "EN_ATTENTE",
    items: (state.products || []).map(p => ({
        productName: p.name,
        quantity: p.quantity,
        unitPrice: p.price,
        lineTotal: Number(p.price || 0) * Number(p.quantity || 0)
    })),
    subtotal: state.subtotal,
    shippingFee: state.shipping,
    discount: state.discount || 0,
    couponCode: state.couponCode,
    total: state.total
})}
>

Télécharger le bon (PDF)

</button>



<Link

to="/collection"

className="btn btn-outline-success"

>

Continuer mes achats

</Link>






<Link

to={`/suivi-commande?ref=${encodeURIComponent(state.reference || "")}`}

className="btn btn-success"

>

Suivre ma commande

</Link>



</div>






</div>



</div>


</div>


);



}


export default ThankYou;