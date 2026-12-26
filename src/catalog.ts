export const sites=[
{key:"detail",name:"APEX",industry:"Auto detailing",style:"Cinematic",title:"Beyond\nclean.",tag:"Precision auto detailing",photo:36,accent:"#ff5822",cta:"Book a detail",items:["Signature wash","Interior reset","Ceramic finish"],prices:[85,165,540],desc:["Foam wash, wheels and hand dry","Steam, extract and condition","Single-stage polish and ceramic seal"],gallery:[0,1,39]},
{key:"garden",name:"Verdant",industry:"Landscaping",style:"Natural",title:"Gardens to\ngrow into.",tag:"Landscape design & care",photo:7,accent:"#e3f690",cta:"Get an estimate",items:["Seasonal care","Garden reset","New planting"],prices:[65,180,350],desc:["Mowing and edging per visit","Pruning, weeding and fresh mulch","Bed preparation and seasonal color"],gallery:[6,42,34]},
{key:"barber",name:"Crown & Co.",industry:"Barbershop",style:"Editorial",title:"A cut\nabove.",tag:"Traditional barbering",photo:10,accent:"#f6d8b2",cta:"Book a chair",items:["Classic cut","Beard trim","Cut & shave"],prices:[42,22,65],desc:["Consultation and a tailored finish · 45 min","Shaping and beard oil · 20 min","Haircut and hot towel shave · 75 min"],gallery:[11,12,14]}
]
export type Site=typeof sites[number]
export const identity={location:'Atlanta, GA',hours:'Tue – Sat, 9 AM – 6 PM',phone:'404-555-0142',socials:[] as string[],domain:'example.test',logo:'',integrations:{simulate:true},sections:['services','gallery','contact'],font:'DM Sans Variable'}
export const findSite=(key:string)=>sites.find(s=>s.key===key)
export const photo=(i:number)=>'/p'+i+'.jpg'

