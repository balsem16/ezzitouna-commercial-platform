import { useState } from "react";
import { useNavigate } from "react-router-dom";
import { useCart } from "../../context/CartContext";
import api from "../../api/axios";
import "./Checkout.css";


function Checkout() {


    const navigate = useNavigate();

    const {
        cart,
        total,
        clearCart
    } = useCart();



    const livraison = 7;



    const [loading,setLoading] = useState(false);

    const [error,setError] = useState("");



    const [order,setOrder] = useState({

        nom:"",
        prenom:"",
        telephone:"",
        email:"",
        adresseLivraison:""

    });





    const handleChange=(e)=>{


        setOrder({

            ...order,

            [e.target.name]:e.target.value

        });


    };






    const handleSubmit = async(e)=>{


        e.preventDefault();


        if(cart.length===0){

            setError(
                "Votre panier est vide."
            );

            return;

        }



        try{


            setLoading(true);

            setError("");



            const payload={


                ...order,


                items:cart.map(item=>({

                    quantity:item.quantity,


                    product:{
                        id:item.id
                    }


                }))


            };





            const response =
                await api.post(
                    "/orders",
                    payload
                );





            const finalTotal =
                total + livraison;






            clearCart();




            navigate(
                "/thank-you",
                {

                    state:{


                        orderNumber:
                            response.data.id,


                        customer:
                            order,


                        products:
                            cart,


                        subtotal:
                            total,


                        shipping:
                            livraison,


                        total:
                            finalTotal


                    }

                }
            );




        }
        catch(err){


            console.error(err);


            setError(
                "Une erreur est survenue lors de la commande."
            );


        }
        finally{

            setLoading(false);

        }



    };








return (


<div className="checkout-page">


<div className="container py-5">



<div className="checkout-header">


<h1>
Finaliser votre commande
</h1>


<p>
Veuillez remplir vos informations de livraison.
</p>


</div>






<div className="row g-4">






{/* FORMULAIRE */}



<div className="col-lg-7">


<div className="checkout-card">



<h3>
Informations client
</h3>




{error &&

<div className="alert alert-danger">

{error}

</div>

}







<form onSubmit={handleSubmit}>


<div className="row">


<div className="col-md-6 mb-3">


<label>
Nom
</label>


<input

className="form-control"

name="nom"

value={order.nom}

onChange={handleChange}

required

/>


</div>





<div className="col-md-6 mb-3">


<label>
Prénom
</label>


<input

className="form-control"

name="prenom"

value={order.prenom}

onChange={handleChange}

required

/>


</div>



</div>







<div className="row">


<div className="col-md-6 mb-3">


<label>
Téléphone
</label>


<input

className="form-control"

name="telephone"

value={order.telephone}

onChange={handleChange}

required

/>


</div>





<div className="col-md-6 mb-3">


<label>
Email
</label>


<input

type="email"

className="form-control"

name="email"

value={order.email}

onChange={handleChange}

required

/>


</div>


</div>







<label>
Adresse de livraison
</label>


<textarea

className="form-control"

rows="4"

name="adresseLivraison"

value={order.adresseLivraison}

onChange={handleChange}

required

/>







<button

className="btn btn-success checkout-btn"

disabled={loading}

>


{
loading
?
"Traitement..."
:
"Confirmer la commande"
}


</button>



<button

type="button"

className="btn btn-outline-secondary ms-2"

onClick={()=>navigate("/cart")}

>

Retour panier

</button>



</form>



</div>


</div>









{/* RESUME */}




<div className="col-lg-5">



<div className="checkout-summary">



<h3>
Votre commande
</h3>





<div className="products-list">


{

cart.map(item=>(


<div
key={item.id}
className="checkout-product"
>


<img

src={
item.image
?
`${api.defaults.baseURL}/products/images/${item.image}`
:
"/images/product-placeholder.jpg"
}

/>



<div>

<strong>
{item.name}
</strong>


<p>
Quantité : {item.quantity}
</p>


</div>



<span>

{
(item.price *
item.quantity)
.toFixed(3)
}

 DT

</span>



</div>


))

}


</div>








<div className="summary-line">


<span>
Sous-total
</span>


<strong>
{total.toFixed(3)}
 DT
</strong>


</div>





<div className="summary-line">


<span>
Livraison
</span>


<strong>
7.000 DT
</strong>


</div>





<hr/>





<div className="summary-total">


<span>
Total
</span>


<strong>

{
(total+livraison)
.toFixed(3)
}

 DT

</strong>


</div>



</div>



</div>






</div>

</div>


</div>


);


}


export default Checkout;