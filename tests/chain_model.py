"""The independent model of one supplier and one retailer, shared by test_chaincontracts.py and test_chainboard.py.

It does not use the game's formulas (the critical ratio, the normal loss function, the coordinating buyback price). It integrates over the demand curve numerically, finds each firm's best order by
golden-section search, and finds the coordinating buyback price by bisection, so a mistake in the game's closed forms cannot be repeated here.

Units as in the game: bikes in thousands, money in $ thousand (so a profit of 53,270 is $53.27M). A bike sells at p, a leftover bike clears at s, the supplier's cost per bike is cs, the retailer pays w,
and demand is normal with mean mu and spread cv x mu (a small chance of a negative demand is ignored, as in the game)."""
import math

def pdf(x):
    return math.exp(-0.5*x*x)/math.sqrt(2*math.pi)

def esales(q,mu,sg,n=3000):
    """E[min(q, D)] = the integral of d x density up to q (Simpson's rule on the smooth part) + q x P(D > q) (the exact tail, from the error function)."""
    lo=mu-10*sg;h=(q-lo)/n;tot=0.0
    for i in range(n+1):
        d=lo+i*h;tot+=d*pdf((d-mu)/sg)/sg*(1 if i in (0,n) else (4 if i%2 else 2))
    return tot*h/3+q*(1-0.5*(1+math.erf((q-mu)/sg/math.sqrt(2))))

def best_q(profit,mu,sg):
    """The order with the highest expected profit, by golden-section search."""
    a,b=mu-4*sg,mu+4*sg;g=(math.sqrt(5)-1)/2
    c=b-g*(b-a);d=a+g*(b-a);fc,fd=profit(c),profit(d)
    for _ in range(70):
        if fc>fd:b,d,fd=d,c,fc;c=b-g*(b-a);fc=profit(c)
        else:a,c,fc=c,d,fd;d=a+g*(b-a);fd=profit(d)
    return (a+b)/2

def model(w,cv,phi,p,s,cs,mu):
    """Returns {'best': (q, chain), 'w': (q, you, sup, chain), 'b': (q, you, sup, chain, b), 'r': (q, you, sup, chain, w_r)}."""
    sg=cv*mu;out={}
    def sold(q):
        S_=esales(q,mu,sg);return S_,q-S_
    def chain(q):
        S_,I=sold(q);return p*S_+s*I-cs*q
    qc=best_q(chain,mu,sg);out['best']=(qc,chain(qc))
    def ret_w(q):
        S_,I=sold(q);return p*S_+s*I-w*q
    qw=best_q(ret_w,mu,sg);you=ret_w(qw);sup=(w-cs)*qw;out['w']=(qw,you,sup,you+sup)
    def ret_b(q,b):
        S_,I=sold(q);return p*S_+b*I-w*q
    lo,hi=s,w   # the buyback price at which the retailer's own best order equals the chain's best order, by bisection (the retailer's order rises with b)
    for _ in range(50):
        b=(lo+hi)/2
        if best_q(lambda q:ret_b(q,b),mu,sg)<qc:lo=b
        else:hi=b
    b=(lo+hi)/2;qb=best_q(lambda q:ret_b(q,b),mu,sg);S_,I=sold(qb);you=ret_b(qb,b);sup=(w-cs)*qb-(b-s)*I;out['b']=(qb,you,sup,you+sup,b)
    wr=phi*cs
    def ret_r(q):
        S_,I=sold(q);return phi*(p*S_+s*I)-wr*q
    qr=best_q(ret_r,mu,sg);S_,I=sold(qr);rev=p*S_+s*I;you=ret_r(qr);sup=(1-phi)*rev+(wr-cs)*qr;out['r']=(qr,you,sup,you+sup,wr)
    return out
