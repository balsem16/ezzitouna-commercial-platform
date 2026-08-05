import { useNavigate } from "react-router-dom";
import { useCart } from "../../context/CartContext";
import api from "../../api/axios";
import "./Cart.css";


function Cart() {


    const navigate = useNavigate();


    const {
        cart,
        removeFromCart,
        updateQuantity,
        total
    } = useCart();





    const increaseQuantity = (item)=>{

        updateQuantity(
            item.id,
            item.quantity + 1
        );

    };




    const decreaseQuantity = (item)=>{


        if(item.quantity > 1){

            updateQuantity(
                item.id,
                item.quantity - 1
            );

        }

    };





    const getImageUrl=(image)=>{


        if(!image){

            return "/images/product-placeholder.jpg";

        }


        return `${api.defaults.baseURL}/products/images/${image}`;

    };







return (


<div className="cart-page">


<div className="container py-5">





<div className="cart-header">


<h1>
Mon panier
</h1>


<p>
Vérifiez vos produits avant de confirmer votre commande.
</p>


</div>







{

cart.length === 0 ? (



<div className="empty-cart">


<div className="empty-icon">

🛒

</div>



<h3>
Votre panier est vide
</h3>


<p>
Découvrez nos produits et ajoutez-les à votre panier.
</p>




<button

className="btn btn-success"

onClick={()=>navigate("/collection")}

>

Continuer les achats

</button>



</div>



)

:

(





<div className="row g-4">






{/* PRODUITS */}



<div className="col-lg-8">



<div className="cart-products">



{

cart.map(item=>(



<div

className="cart-item"

key={item.id}

>





<img

src={
getImageUrl(item.image)
}

alt={item.name}

/>







<div className="cart-info">



<h4>
{item.name}
</h4>



<p>

Prix :

<strong>
{" "}
{Number(item.price).toFixed(3)}
 DT

</strong>

</p>







<div className="quantity-box">


<button

onClick={()=>decreaseQuantity(item)}

>

-

</button>




<span>

{item.quantity}

</span>





<button

onClick={()=>increaseQuantity(item)}

>

+

</button>



</div>



</div>








<div className="cart-right">



<h5>

{

(
item.price *
item.quantity
)

.toFixed(3)

}

 DT


</h5>






<button

className="remove-btn"

onClick={()=>removeFromCart(item.id)}

>

Supprimer

</button>



</div>






</div>



))

}



</div>



</div>









{/* RESUME */}



<div className="col-lg-4">


<div className="cart-summary">



<h3>
Résumé
</h3>






<div className="summary-row">

<span>
Sous-total
</span>


<strong>
{total.toFixed(3)} DT
</strong>


</div>







<div className="summary-row">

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
(total+7)
.toFixed(3)

}

 DT

</strong>



</div>








<button

className="btn btn-success w-100 mt-4"

onClick={()=>navigate("/checkout")}

>

Commander

</button>






<button

className="btn btn-outline-secondary w-100 mt-3"

onClick={()=>navigate("/collection")}

>

Continuer les achats

</button>





</div>


</div>






</div>


)


}



</div>


</div>


);


}


export default Cart;