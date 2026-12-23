import action from "@/components/Action.module.css";
import { featuredReview, googleRating, reviews, type Review } from "@/content/reviews";
import { links } from "@/content/site";
import styles from "./Reviews.module.css";

function Quote({ review, className }: { review: Review; className?: string }) {
  return (
    <figure className={className}>
      <blockquote>
        <p>{review.text}</p>
      </blockquote>
      <figcaption>
        <a href={links.googleListing} target="_blank" rel="noopener">
          {review.author}
        </a>
        , {review.stars} stele pe Google
      </figcaption>
    </figure>
  );
}

export function Reviews() {
  return (
    <div className={`grid ${styles.reviews}`}>
      <h3 className={styles.title}>
        {googleRating.score} din 5, după {googleRating.count} de recenzii pe Google.
      </h3>
      <Quote review={featuredReview} className={styles.featured} />
      <div className={styles.rest}>
        {reviews.map((review) => (
          <Quote key={review.author} review={review} />
        ))}
      </div>
      <p className={styles.source}>
        Recenziile sunt redate cum au fost scrise. Nota a fost citită pe {googleRating.readOn}.
        <a className={`${action.action} ${action.quiet}`} href={links.googleListing} target="_blank" rel="noopener">
          Vezi toate recenziile
        </a>
      </p>
    </div>
  );
}
