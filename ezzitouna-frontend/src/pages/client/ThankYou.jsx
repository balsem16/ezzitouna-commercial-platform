import { Link, useLocation } from "react-router-dom";
import api from "../../api/axios";
import "./ThankYou.css";


function ThankYou() {


    const { state } = useLocation();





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


Commande N°

<strong>

#{state.orderNumber}

</strong>


</div>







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
state.subtotal.toFixed(3)
}

 DT

</strong>


</div>






<div>


<span>
Livraison
</span>


<strong>

{
state.shipping.toFixed(3)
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
state.total.toFixed(3)
}

 DT

</strong>


</div>





</div>









<div className="thank-actions">


<Link

to="/collection"

className="btn btn-outline-success"

>

Continuer mes achats

</Link>






<Link

to="/home"

className="btn btn-success"

>

Retour à l'accueil

</Link>



</div>






</div>



</div>


</div>


);



}


export default ThankYou;