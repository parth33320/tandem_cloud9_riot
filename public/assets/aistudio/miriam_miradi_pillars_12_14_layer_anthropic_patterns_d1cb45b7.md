

Anthropic's engineers stopped building a new agent for every single job. That sounds completely backward until you see what they are switched to building instead. They build Agent Skills. They compare it to apps instead of operating system for a computer. All sounds good, but most apps are worthless and so are most of the skills. Why? They are built at level 1. Here is the real truth. Anthropic's advice is only useful when you build skills at a higher level. That's what separates a real AI product from a cool demo. In this video, I'm building legal AI agents with real data. with that, I show you what a skill is, how to build a great skill level by level from 0 to 6. and the good news is you can build this for any industry. If you're new here, I'm Maryam, PhD with 20+ years in AI. Built 400+ production AI agents. And nowadays, through my AI Agents Mastery Program, I teach thousands to build production AI agents. Okay, let's build all these 6 skills with these legal AI agents. As I said, a skill is like an app on your computer. You have the model, agent, and skill. And for our legal AI agents, we are gonna do 4 tasks that each lawyer needs for their contracts. They're gonna look at the max they can lose, so liability cap, determination, would somebody walk away, and the notice date, or renewal, does the contract renew itself, and also some kind of governing laws, which states or countries or what kind of laws applies to that contract. We're gonna take these 10 real contracts already checked by lawyers. We are using it from this dataset, CUAD, which is on this GitHub if you want to download it. You will use No skill at the left side here, Without skill for those 4. If I click on each of them, you could see what exactly the contract is about and also the governing laws. And these are the contracts, each of those 10 contracts, exactly what's inside, about the contract. What we need to do, which company, what is it about, and that is a US-listed, for example, company. Let's do level 1. We review the contract. about 30 seconds and we have it. What we can see is that the governing law is working with step 1. Without skills, also the governing law is passed. And perhaps because the LLMs are already trained on them. Let's take a look at Level 1. Level 1 is about writing down your steps. So Claude loads a skill one part at a time. So we'll first have this description from the SKILL.md, then you will go to the steps, the playbook, and then the script. So the first part Claude needs to read the description to decide if it's the right skill. And what's the description? It's this part. We look at the contract review and there is a description about firm's first pass contract review. And when asked to review a contract or flag its clauses. So it just has that thing here that you try to match. So a skill list, we have a task, we match it, and then load the skill that matches that description. So basically two fields decide that: the name and the description. In this case, "contract review" and then the description of what is that contract review. In this case, we have just reviewing contract and flag it closes. So if you look at here, we also have these flags: green, amber, that has been done in both of them. And the way that you do this right is that SKILL.md has this open standard. If you go to agentskills.io It just shows you how to set the name and description. Folder layout is quite straightforward. And this is the website where you can go. And this is at agentskills.io and the standardization way to give agents new capabilities. And expertise. And the fact is those steps are determining that the procedure needs to be done and that makes it very standard. that makes it an improvement versus LLM that can do anything they want. So if you have Read, Decide, Write, and Grade, the skills will give those steps to your agent. your agent will follow those. Looking at the steps, for example, here, these steps are always written in normal English. So for example, step 1, read the contract and find the clause for each check. Step 2, decide the flag, so say whether each clause is green, amber, or red. Step 3, write the review JSON exactly this shape. You give the shape and one entry per check and quote the exact sentence. and the way you can write all of these SKILL.mds and get a lot of training from it is from Anthropic's own skills. It's a lot of good examples. I have a video also on creating a skill from scratch, But looking at Anthropic Skills can teach you a lot. One of the famous ones, for example, is the front-end design. PDF, PPT, and here you can find also the Skill Creator. Just create a skill, modify and improve it. And if I click on my Level 1, the one that has been approved. You can see it has used Skills and then Read and Write. Now we are going to Level 2, Definitions. I'm gonna run this one. Without skills, none of them is correct. And with skills, all of them are correct. So what is this level 2 about? It's about definition. So write down what your word means, because you have of course these dictionary of the words about each company, each industry. So for example, here a word can mean something else at your firm, like the max cap. So do we have cap? So max we can lose? It's not very obvious on this sentence on the mPhase contract. So if you just read it, you say no cap, but based on the firm's definition, there is a cap. I click on it. So here, looking at this sentence, it fits the second one: an exclusion of indirect or consequential damage or lost profit. And in this way it can get flagged. So just look at the playbook, who found it, give it to the lawyer. And it will bring it to amber or red based on what we have explained. So here we have in the governing law it's a broad red, and here in the renewal is it amber. This is also the level where your skills is not just a list of steps. It could be some kind of definition, a complete playbook from your government, from your company, your country, your state. you can have a file, a complete database. You can have artifacts. For example, Claude design needs your fonts and colors and layouts and those kind of stuff. That's actually an artifact. Fact. And one line could be something like, "Grill me one question at a time." I think one of the famous skills has just a few lines in it. And what I use of course is Claude contracts that have been labeled by the lawyers. Level 3 is about scripts. I'm running it here. And it is showing green on everything and also quite fast. And I tell you why is it fast. Script is about reading the whole contract. It's just kind of waste of tokens. So instead of reading the whole contract, we are reading scripts. basically using codes to work with our input. So how it works in, for example, this example, which law, you go to which law. This validity, construction, and performance of this agreement shall be governed by the laws of the State of New York. So we don't need every country and state, but that specific part. And by searching that with code, we are gonna save a lot of tokens. So, for example, find a clause. So we'll find the state of Florida or state of New York, and then we will just go and use that specific contract. So, in the code, we have search patterns. So, liability cap, termination, renewal, and governing law—the four jobs that we have here in our legal AI agent. And we basically gonna search for them. It could be also like more sophisticated code, but this is like very, very simple code. And what our SKILL.md more refer to is which files we need to use in step 1. And after that, we are gonna find that reference, get some kind of playbook, in this case, for example, for New York, and then do the output to some kind of JSON and output. And you can see, just kind of run a program instead of steps. And if you go to Anthropic's document Skills, they also use this, for example, to PDF, DOCX, or XLSX. So this one, if I go to SKILL.md, you can see that they are using code: PyPDF, split PDF, metadata. This complete code. By the way, everything here is in my AI engineering book that you can just download from the description. and now level 4 is tested. we're gonna test if it's loading and if it gets it right. And for that, I'm gonna review 10 contracts. This is of course some kind of evaluation for your agent skills. So we are running it on all the contracts. It takes a while. So level 3 with skills is already done. Without skills, as you can see, a lot of red. And by that, we basically reached the level 4 when we want to see. And the result shows that only 1 of the 40 has been missed by skills, and without skills 28 out of 40 has been missed, all of the red blocks. And also it means that The flags has been missed on the liability, termination, renewal, and governing law. And the way you can see it on dashboard are these icons. The 4 tasks that we have given to the contract. So in level 4, we tested: does it load? So 6 out of 6 has been loaded. And is it right? 39 out of 40 were right. And both tests are in the code. So basically it's level 3 that we test on. so many different loads and contracts. So we have the loaded here, the founds, and the flagged ones. Now that we have already evals on them, we can also improve them. We can go to Level 5. and level 5 is when it makes mistakes. We want to learn from the mistakes. Same as the agent themselves needs to be self-improving, the skills needs also to be self-improving. And that's about termination, for example. so if we look at that one mistake that came from our evaluation, we want to learn from that. Imagine that you run it for 200 times and there are 3 or 4, you want to actually learn from those mistakes. in this case, for level 5, that one mistake was saying that there was just one check. so Skill found it, but Lawyer didn't find it. It was the term shall conclude on October 31, 2010, unless renewed by agreement or sooner terminated. What we can do is just add a rule. Does not count. Learn from a real mistake. A bare mention with no way to renew, like "unless renewed by agreement," no automatic renewal, no option, and no promise to negotiate renewal is not found. So we just give actually that rule to to fix the problem. And that's why when I run for self-improving, is improved basically for the future to find that problem. So simply put, a mistake becomes a rule and a rule becomes a rerun. It's really important that you read the skill before you install it. Find, check, always tweak. And to do that, I already showed you the Skill Creator. You can also go to skills.sh. The skills are reusable, capability 1.5 million skills here. Anything you just find, and of course At the top you have Find Skills, Agent Browser, HyperFrames is for video editing and animations, Grill Me from Matt Pocock, Reddit, etc. Level 6 is about Maxxing with Minimalism. And here is when you want to see if you run a lot of contracts, how many of those contracts are in your way, how many of them are just kind of making your work worse than better. That's why we want to just remove any skills or any instruction and just decrease our problem. In this case, zero in the way. And the whole point is that Claude does better sometimes without skills and you want to see which one is really adding values. In our case, none of them got in the way. general rules is when to use skills, when to use MCP agent. Plus skills. for your procedures, your definitions, use always skills. For live data from another system, use for example MCP, any kind of tool calling, use MCP. For long work, state, and so many tools together, you can just combine agent plus skills. And the decision tree that you're gonna use is If your skill isn't working, it never loads, there is some wrong or vague labels. So make your name and description correct. If your skill is different every run, the steps are not quite clear, make them much more clear. Maybe add some kind of code to them. If there is a wrong definition or a flag, maybe the rules are missing. So you need some more reference files. Bring things that are really from the industry. If your skills is exact for some repeated work, always use code for some things like search, count, format. Just use a script, use code. If you run with and without and you see without delivers a better job, then just trim the skill, remove it, and work with only your agent. So don't forget to download the free AI engineering book from the description. now that you know the levels of skills, It's really important to build with them. Watch this video where you can build with Agent Skills, and I see you there.




////////////////
/////////
----------



Imagine you could look at any agent project idea and know exactly how to turn it into a complete agentic AI system. You know which components you need and why no matter how many new AI tools and frameworks are introduced this week alone…This is what I want to teach you in this video I will build one agentic AI system from the ground up through fourteen design decisions. So by the end, you can design and build any agents for any industry and experience the joy of creating something that adds real world value If you're new, I'm Maryam PhD with twenty plus years experience in building AI system across many industries And nowadays, with my AI agents mastery program, I educate thousands to build production AI agents So layer one Because you are building a product with AI in an agentic AI system, the first thing that you need to have is product first mentality. If you are building an, airport, an entire airport agentic AI system, it is important you have product requirement. What is this system supposed to make better If you say, just build a smart airport agent, you are not giving a clear outcome or boundaries or authority rules, nothing. So it's bad requirement A better way would be to just give I need to make these clear outcomes. So the input would be booking flight baggage data, evidence recommendation latency, response time restriction in our decision, the outcome should be, are we reducing the waiting time? the missed flight? handle our luggage the whole staff authority? for a flight between Amsterdam and San Francisco all these systems needs to work together So for our product requirement, the task scope would be outcome. What should be improved? Boundaries. What's inside and outside of the task? Constraints. The limitation that system needs to respect for authority What's agent responsibility and authority, and what's the human responsibility and authority And the skill which is so great for the requirement is this one, BMAD. And I have a video where I compare product requirement skills, like superpowers, Gstack, and this one came, at the top Layer two In this layer, we are looking at a orchestration design. What's next? You know those flow that you have in your system? That's actually our orchestration What happens if you don't have that flow and coordination? shopping AI Agent and go to gate at the same time person can get conflicting instructions, no real workflow, and also no clear hands off In the case of you are asking about the duty free, we need to look if our person has enough time remain to the flight before they go and do the shopping On a higher level, orchestration doesn't mean that you're just putting some AI agent and ask them to work the multi agent system. It's more of like deciding who owns the progression through the work So you have requests and orchestrator, and next step, what is our deterministic workflow, when we are using router , who is managing all of our AI agents, and what kind of handoff do we do between our AI agents And this is where all of those AI agent framework come to light. When you're hearing something like LangGraph, CrewAI, Pydantic AI, OpenAI, and Google ADK, they are basically Python packages. I teach them all in my AI Agents Mastery, and all of them are quite similar. Some of them are really good in determining orchestration and Google ADK in my opinion is the best one And to give you a shorter way, I have a free thirty minutes deep dive plus two free guides, and everything I mentioned in this video is also in those production guides, and you can find it, in the description You can just download it from the link in the description. If you have even less time, this is a fast tracking AI Engineer guide, and you can download from the description and take a look at it in your spare time Layer three This is where we are talking about agent boundary design. The first Instinct that most of the people have is let's make one really smart AI Agent and give it every tool in our, airport example, you will have travel documents, missing luggage, shopping, gate changes, passenger assistant, rebooking, all of that. so lots of tools and decision making, which makes this enormous action space Instead, what you want to do is to separate reasoning and responsibilities. the passenger assistant agent just look at the passenger journey. And the whole logic of baggage, and the other one connecting and planning the flights. And you have to keep these, capabilities, simple, But that doesn't mean you have to go ahead and do like, twenty AI agents In my book, I say you don't need that most of the time with five to six, AI agents you can really manage. splitting work doesn't mean automatically more agent. Some of the responsibilities should remain as tools and deterministic logics So the rule of thumb means that agent boundaries should reduce reasoning complexity, but keep the architectural, complexity low as well And one of five frameworks that I, teach is OpenAI, which is so intuitive. handoff is just an handoff here So for this layer, take a look at OpenAI agent SDK layer four If we have a very powerful AI agent, but you're giving it wrong information, wrong context, then, the answer would be always bad. So in the context design imagine that you will have an AI agent and we are asking can I collect my duty free order before boarding In our airport agent AI system if we give entire travel history or departing flights, every airport shop , Old passenger, messages, the context get overloaded. And these are actually all irrelevant information that we are giving So in this case, what's more important is geospatial data and routing tool. Because the only thing that we want to know is that this person gonna need to go to that gate and some kind of, collection and the passport control and how this path is still keeping them on time for their flight So relevant would be more the passenger location, duty free collection point, departure gate boarding closes, at exactly what time, And also the speed of the passport control So on conceptual level, you go with…from raw information to context builder , and then based on that, you will have some decision specific context You know these marketing, funnels? Context is also like that. You want to construct that context per decision, not simply giving everything to your system I have an advanced context engineering video where I give you all of these laws where you can just learn how to do exactly and when to do what kind of context engineering…Now we have layer five In anything AI all of the posts and articles They put memory in this giant box But memory is not one thing. So airport policies life gate information, passenger preferences, boarding progress these are all completely different memories source of truth What works actually is to have the knowledge separate from the context, separate from the memory, separate from the state. Because in layer five where the state and memory design happen, we want to have the knowledge, for example, to check points for this journey from the context, passport control or any kind of things that happening in the future. You want to have it in our context where memory is more the preferences of that passenger , And in a state, we say, for example, check-in is completed, by drop off is completed, security is completed, but the passport control is still going on And if the AI agent restart we know exactly where the passenger is still And the point is that you have to store different kind of information according to what they mean and how we are gonna use them Two really good one for memory as resources This is the graph memory of ZEP. Love it. It's temporal knowledge graph, one of the best AI memories out there. And Mem Zero, which is, a kind of a standard, so many people use it You can check out the GitHub of both of these Then we have layer six You know that for a while when retrieval augmented generation RAG came in, everybody was using similarity for answering questions, putting everything in that vector database and then, retrieve it But some questions cannot be answered using that similarity method of in retrieval augmented generation So if you say in the airport example my gate changed, what happens to my journey and my Bag then if you cannot use the airport frequently asked questions and gate directions and baggage guide the similarity to find and follow the size of this new gate That's too generic answer not correct answer because we want that passenger to be linked, want its baggage to be traced, and also the route should be checked This is where we need knowledge graph we need some spatial and geospatial, data for a person to see. Okay. This is your location, and these are all of the checkpoints in between, and this is where you get your new gate So this passenger booking flight new gate and also the Bag and the latest scan What's important in the knowledge design is that, So for example, we have graph retrieval and we have graph structured knowledge. You need to choose based on the structure of the question. Sometimes similarity search is really good. and sometimes the relational reasoning is better, which is then we are using our knowledge graphs I have a video on, graph engineering where I built a complete road engineering with graph engineering a real world example that you can learn a lot from it Then we go to layer seven You know those LLMs, hallucinations that we just spotted we are looking at them like in a failure, and try to fix them We also have hallucination in action for example, for the airport, to search the bag location you need the AI agent to read it and it's low consequence. But if you want to update a delivery address, that's kind of Write, so it has a higher consequence. And the highest would be, for example, to cancel a ticket buy a complete replacement that has the highest risk for a passenger And in our action design, we want our agent to have this clarity. Okay. I have read, read only tool access. For the Write, updating delivery address, validate confirm and Log the update. in the cancel ticket, it's commit. validating booking plus price, authorization from the human , prevent any kind of duplicate execution. the more consequential the action is, the stronger your execution boundary should be. the framework that can do this really good is Pydantic AI, also one of the one that I teach. Pydantic AI then it Can help you really to sharpen this kind of action design Then we have layer eight In our authority design our agent recommends something but should be allowed to execute that as well a bad agent will have, like This document needs inspection. Agent says, okay. I approve this, passenger myself, and then I clear it and send it to the, passport control That's mixing recommendation and authorization What you want to do is that the authority lives outside the agent. So you have the agent propose something For example, out passenger for document inspection and then external authorizations give you the allow or the deny the agent propose something. policy and, authorization layer. allow deny or human approval in between, and then the two will execute what is approved So OpenAI has this human in the loop And the only thing that you need to do is just say need approval is…true Then we go to layer nine I've built four hundred plus production agents. The failure pattern I see the most often is adding unnecessary complexity So people will pick up for every capability another agent but interaction design is something else for example , flight departure gate, you need a database or Tool. total baggage fees, then that's a deterministic Code latest baggage policy that's retrieval And then finally, if you need a specialist to investigate a missing bag across multiple systems and plan the next step, then you need an agent perhaps So don't build a gate lookup AI agent and a working time AI agent and a baggage wait AI agent and a policy, lookup AI agent The gateway copy said database tool, walking time is deterministic tool, baggage weight also deterministic tool, and, policy lookup is most of the time a retrieval This is also the layer that we are using MCP and agent to agent handoff. Because MCP allows us to use a lot of these tools, from outside, which are very capable And AI agent to AI agent gives us the communication agent to agent hands off And next to MCP module of my own AI agent mastery, I really like this build and deploy Blog from MCP, Also take a look at the agent to agent protocol GitHub Then we have layer ten This is absolutely where we have the demo agent separated from the production agent Because the agent shouldn't be responsible for keeping themselves alive So naive version will be to just say, well, not done , think, and call some tools which is good for a demo, but we need to have API times outs container restarts, human approvals and external services to know where does the execution resume For our layer ten run time design So bad execution will be, okay, some baggage investigation case open, waiting for the next scan And then in between, we have the service restarting the progress is lost, And then somebody completely forget about that case which is unfortunately the reality of a lot of systems, right now So in a better world, you want to have durable run times. So if you have an investigation of the Bags, every time that service restart, it just knows where it is, goes to the place that it needs And to do so, we are asking the agent to own reasoning and the run time to own the execution execution includes, checkpoints retries cancellations times outs budget persistence, and resume And there is nothing better than langchain that can do this whole process from all of the frameworks It has a really systematic way of handling All of our run time designs Then we go to layer eleven This is where recovery design happens. If your workflow works when all of the steps are done successfully, there's something wrong with that workflow Because in real world, we don't have successful every step In real world, we have Okay. confirm the delivery address I have got some baggage then I want to request some, vehicle but then API time out happen the system goes and repeat every step So then you have two deliveries and two completed work repeated duplicates So you should know I have address confirmed, have my baggage case updated and then the request here, you need some kind of confirmation And also for the outcome, we want to check the original request If accepted, save confirmation. If that's absent, you retry with the same key. So, idempotency keys are really important here And to build recovery design, which is durable , we must be able to run, retry, and resume without producing, inconsistent side effects this gives us a state, checksums, idempotency, and durable execution for, recovery design, use, Saga Pattern from Microsoft works with the forward steps and compensating actions, which delivers us that recovery design that we are aiming for Layer twelve evaluation, evaluation, evaluation One of the most dangerous agent failure is when the final answer looks…correct. So you can ask something so simple as, you can collect your duty free order and still reach the gate. Sounds really simple on the surface But if there are hidden failures in the process, wrong location, invented the path, same API called three times, or the access restriction ignored the correct answer can hide some unreliable process, So that answer is not really trustworthy better to evaluate the process than the outcome. Do we have the correct passenger location a valid route? the timings? the arrival time so for us, we need to check how the agent got there, as well as what it answered For the agent, you want to evaluate in every RUN the decisions, evidence, tools, routing, retries, costs, latency, and all of the policy and compliance things and then the final outcome Google has a very good resource for this one, the agent evaluation guide These are all of the agent eval tools. all of these resources in the guide. You can grab it And now you are in layer thirteen observability In reality, saying that an agent failed is almost useless Imagine our observability show That AI has failed But that doesn't add any value We want to know Is it a wrong input? context outdated tool failures So the failure is visible, but we want to know the cause of that failure When we trace it, we find that the context builder had really Oudated information To capture our observability we do input context, decision, two state and then next, decision go through this process of observability a very good project We do a diagnostic of diseases based on the eye scan and I did observability on that one. So check out that one. layer fourteen is that knowing about failure is not the same as improving them we want to have this layer of learning design one common mistake is it to just have one complaint and then just rush and fix that complaint Preferably, we want to find patterns It could be changing retrieval, changing context policy, could be changing routing, updating memory Just to name a few, So Learning design means improvements in a controlled way. And we can do it with going to run, trace, evaluate, then we classify…those failures as patterns. update, retest it again, and then deploy it. And then we can always keep those for the next cycle I have a really good build on continual learning for a wind turbine system And I use isolation forest from machine learning to detect these outliers of the Patterns of maintenance the final architecture for our agentic AI system that goes through all these processes The more you're clear about each of these steps The better and more clear this workflow will be , and the less failures or problems you will have along the way… you know these fourteen layers, I encourage you to build projects with them. join my agents mastery if you want to learn about twenty of these projects watch this video when I show you five different projects and five architecture So you can build real world projects I see you in that video



Everyone is obsessed with the smarter AI agents, but it is the AI architecture that quietly decides who actually ships.  
The right pattern is often the difference between a cool demo and a real AI product.  
Today I will explain 15 agentic design patterns split into 3 tiers.  
Each one comes with a reusable structure, its goal, real-world use cases, an accounting example, Google ADK and LangGraph Python code, and the arXiv paper to go deeper.  
And the good news is all 15 are built from the same few building blocks, you just combine them differently.  
Let's start with tier 1, single agent patterns.  
We're gonna look at ReAct, Plan-and-Execute, Reflection, and Tool Use.  
ReAct, as it is obvious from the name, reason, and act.  
The agent will just look at the result and reason about it and will determine the next step. So every time it answers, the answers will bring something like a tool, and then the result will be read.  
And if that result is answering our question, then we give the answer.  
Otherwise, it go back to reasoning about the answer.  
So when the result is not complete, it just goes back to thinking again.  
So the goal of ReAct is each result decides the next step.  
There is no fixed recipe, and the result actually is steering our process.  
For real-world use cases, think of customer support.  
If you have an order, then the customer will ask a question, and based on the answers, we will have the next step and the next step.  
It's the same for healthcare.  
When a patient just come in and has some question, then the next step could be the drug database and looking at the patient current medication, and that determine the next step again.  
For the software teams as well, you have a code, you test it,

something comes out of that test, and based on that test, basically you are going and fix the problem.  
For our accounting example, if someone says a bill, there is no tax number with it, then agent needs to search, okay, tax number, which rule, okay, rule number 7, read the book about it, read the manual about it, and then hold the payment, and then it will answer.  
How do you code it with Google ADK versus LangGraph?  
Google ADK uses LLM agents and a planner, ReAct planner.  
So you are just choosing an LLM agent and research, and we say it's a planner.  
And in this way, you make it a ReAct, a reasoning and act agent.  
For LangGraph, you use it differently.  
You just have a graph which is node and edges.  
each node is an agent, and the edges are the relationship between those agents. In this case, we add a Research node.  
We give it some tools, a conditional edge that if it's necessary, go and research.  
The paper that I recommend for this one is ReAct.  
Synchronizing Reasoning and Acting in Language Models, which is from Google.  
It's a very good read.  
Take a look at that. so number 2 is Plan-and-Execute.  
This AI agent pattern design is about first planning, then executing.  
So what you do is just write a plan, could be 3 steps.  
All of those steps are done, then the results will be reported.  
And the whole goal is that we finish a long job based on these steps without getting lost and without actually skipping any step.  
And that planning will be really suitable for these real-world use cases.  
For example, travel. If you go to any place or any vacation, you need flight, hotel, day-to-day schedule, and you need some kind of planning for that.  
For data analytics, the same.  
It starts with data understanding, data preparation, then it goes to analytics, visualization, summary, And all of those steps can be planned before.  
Then we have also in IT operations, so if you have a migration, then you always do that step by step and based on a plan.  
In our real-world accounting example, we make a plan.  
for example, check our records, check who sent it, check the rules, and the executor will just do all of those steps.  
And the way we code that with Python for Google ADK, first one, again, another LLM agent. we just import both LLM agent and Loop agent.  
And then we have an executor which will run all of these steps.  
And a sequential agent will get a sub-agent, which is the first one is a planner.  
And in a loop, we'll ask those sub-agents executor to run all of the steps.  
For LangGraph, is a slightly different.  
Use the task for making a plan, then do some check about that plan, and then on checkpoint we'll have a memory which remember all of the previous steps.  
Use first the plan and then go ahead and in a for loop just do the plan.  
The paper that you can read for this is Plan and Act, and that's improving planning of agents for long-horizon tasks, which is a really good one when you have tasks that takes a lot of time.  
The third one is Reflection.  
As the name says, you want to check your work.  
So just write a draft, check the draft.  
After verification, you say it's good or not and just fix it.  
A few times. And if, for example, after 3 times,

there is nothing really useful about it, then you go to human review.  
And the goal is basically checking whatever you are making before sending it and not just sending the first try.  
And the real-world use cases that you can think about is like marketing because your reputation is important.  
You want to send things when they are according to the brand rules and just fix it before you're sending, like fix the tone and everything.  
In legal, it's the same.  
not just a draft contract can be sent.  
You have to take a look at the missing terms, everything.  
This is important. And it has a lot of consequences.  
Education is the same.  
the consequence would be your grade, for example.  
If you want to send an essay, probably you just review it a few times, critique it yourself before you send it to someone.  
And in our accounting example, think of a bill that has been sent.  
If agent just not check it, it could be that it forget the tax.  
And just send it over.  
And by checking it, it can be just adding that number.  
And imagine that we will have a number of transactions.  
And with all of that, our agent just forget about tax, then it's gonna be very costly.  
And how do you code it with Python code?  
using Google ADK, again, we are using our same building blocks, LLM Agent and Loop Agent, just slightly differently.  
we have a verified tool context, and then we have an extractor which is like the tools verified, and then some instruction, and a reviewer will look at this review and the extractor work inside a loop agent. In LangGraph, we use something completely different which is called command, and command What it does is just determine what is the next step.  
Okay, in this case, you say after 3 times, go to a human review, but before that, do the self-review. And Command also remembers all of the steps.  
So it has 2 functions at the same time.  
So slightly differently, and the end is End node.  
If you go to the End node, your agent is ready.  
And the paper for this one is the Self-Refine: Iterative Refinement with Self-Feedback.  
It's from NVIDIA and Google.  
It's a really good paper and gives you a lot of ideas.  
And the last one in this tier is Tool Use.  
this is where we are really using real tools.  
Instead of letting LLM to reason about anything.  
so it's always picking the tool answering the question based on data.  
And the reason for that is that our goal is to use facts and not reasoning.  
And those real numbers- are in these kind of real worlds, like in banking, logistic, or office work. In banking, you don't want actually that your bank account balance just be invented by LLM.  
You want an accurate API call and a real number.  
Same for logistic. If a delivery truck is somewhere, They want to know the exact weather and also the exact traffic services to know if they can deliver something.  
Same for office, you want a free slot, something is free or not, and you can book a meeting for it.  
So whenever you need actually some deterministic work.  
In our accounting example, if somebody says, how much do I owe you?  
You don't guess, just go ahead, look up in some database and answer it based on real data without any kind of reasoning. In the Python code for Google ADK, we will have a read invoice function just for real data.  
This is our tool. so the way you're using it most of the time, you write a function and then you add that to your LLM agent as a function tool.  
in LangGraph, you just write tool and then you define your function.  
Bind the tool to LLM and then use that one in a tool node.  
And for the paper, this one is really great.  
Toolformer: Language Models Can Teach Themselves to Use Tools, which is from Meta AI Research.  
Now we are moving to Tier 2, multi-agent orchestration.  
So we are gonna talk about Orchestrator-Subagent, Supervisor, Parallel Fan-Out, Fan-In, MapReduce, Debate, Hierarchical Agents, Sequential Pipeline.  
number 5 is Orchestrator: Delegate the Work.  
So you have some kind of lead agent, and then it will just give it to a number of workers Each one of them just basically does a specific job, and the lead will combine their answer.  
And the goal of this is to split one job into parts and then just merge it.  
when you have one agent doing everything, it's kind of a slow and messy, and this is more getting clean answers.  
It's not suitable for every kind of use case, but it is suitable, for example, for insurance. In the insurance, you have real clean splits between the departments.  
So you have damage check, you have policy check, a fraud check, and all of that can be done by a specialist.  
For real estate, the same.  
You have the property itself, the price history, neighborhood, some kind of legal checks, research.  
You do literature review, and then some kind of citation agent.  
For our accounting example, we could have like a worker for a ledger agent checking a record, a supplier agent just like check who sent it,

and then we have the policy agent check the rules, and then all of that goes to one report.  
And how do you code it in Google ADK?  
For this one, we have an audit lead.  
That's basically our boss agent.  
And then we have a number of tools which are like agent tools.  
Ledger Agent, Supplier Agent, and Policy Agent.  
And the instruction is to just combine them.  
In the LangGraph, you make an Orchestrator and then use a Dispatch, so each task get its specialist like for assignment, and then we add some kind of conditional edge to it.  
So we say, if you are an orchestrator, then dispatch it to these 3.  
That's actually how you program it in LangGraph.  
For the paper, this one is really great, HuggingGPT: Solving AI Tasks with ChatGPT and Its Friends in Hugging Face.  
So this is some kind of Orchestrator-Subagent, really good one to just take a look at.  
it also have a GitHub.  
By the way, you don't need to remember any of these resources or examples or use cases Everything I mentioned in this video is all in a free guide.  
Just download it from the link in the description.  
Number 6 is Supervisor.  
as it's clear from the name, some kind of supervising, routing, inspecting, A supervisor always hands the work to the right worker.  
So if you have a supervisor, it looks at the work itself and also gives instruction.  
Okay, I don't think that this is good, and go ahead and improve it.  
And it's not just handing the task but also supervising if it's good enough.  
And the goal of the Supervisor is to route each task based on the careful consideration. And in this agent's design pattern, there is no randomness.  
You have always this careful routing.  
and the real use cases could be something like customer service, especially when you have a ticket, should be routed to the right worker.  
in hospital you have also the same, it's the triage, you have just exact department which is suitable for what patient, what kind of complaint they have.  
In the telecom, it's also the same.  
So if you have an outage report, you want to route it to network or billing agents, for example.  
In our accounting example, if the supervisor asks, is this bill already paid, then you have, one of the workers would just check out.  
So the other one could be about policy, but this one is checking the record.  
And in this way, you never pay twice because you're doing actually like the specialized agent. how do you code Supervisor?  
In Google ADK, you build an AI Agent, an AuditSupervisorBaseAgent.  
You give it the task, have some quality gate here, and if it's passed, then you just pass it.  
Where in LangGraph, you still use that command that I said.  
So again, you have a boss, a supervisor, and ledger, which is report back.  
Both of them using command.  
In this way, we know that both of them are remembered and also go to the next step based on what is necessary.  
And the paper for this one is from Microsoft, Magentic-One: A Generalist Multi-Agent System for Solving Complex Tasks.  
it's a really good paper from 2024.  
And number 7 is about Parallel Fan-In/Fan-Out.  
It's doing all at once, different workers working on different checks at the same time and on the same input.  
And at the end, you just basically merge that.  
And the goal is to run those different checks exactly at the same time.  
it is just faster. You can do them in one go.  
And for the use cases, think of e-commerce.  
You have one item, it should be the price, the stock, and delivery time.  
All of that needs to be known.  
And then you can merge them and show it.  
For email security, email links, what kind of attachment it has, and who is the sender, All of that shows the email security.  
And for lending, it is credit score, income, and fraud risks.  
and for our accounting example, it could be that one bill has 3 checks.  
It could be the ledger agent, supplier agent, and policy agent.  
You do all of that and combine it in one report.  
The way we are coding it at Google ADK, we have just a parallel agent, which is amazing. And then you just use those 3 sub-agents as parallel.  
Then you use the LLM agent to merge those.  
And finally, we do the audit and the checks as sequential.  
for LangGraph, we are doing completely different.  
if we pass any of these checks, then it will overwrite it.  
So to get rid of that overwriting, use this annotation for the operation.  
Put all 4 of them in a for loop, add it to the graph.  
That check will start there, and then add edges.  
And it will report. But every time that it's reporting, it also reports from which of these checks has been done.  
So then we do not overwrite it.  
For the paper, we have an LLM compiler for parallel function calling.  
It's also a really good paper.  
Now we can go to number 8, MapReduce.  
MapReduce just copy the workers and you have just one worker who copy that every time in a batch for all of the same jobs, and then combine the results.  
Let me show you how it is.  
For example, you have a 500 bill.  
There is something happening halfway, but then you have one agent, a huge pile. Instead of that, you do same check, but you give it to different agents.  
And it's kind of you create those workers and you threw them out.  
In this way, you never get this bloating of agents as well.  
And where can we use it?  
We can use it, for example, for legal.  
If you have 500 contracts, you want to do exactly the same thing, you just give it to 500 agents or workers.  
And then every time they are finished with their check, you can just remove that agent.  
You can also do it with retail.  
If you have thousands of products, you need to do summarization for all of them one by one.  
So it's a kind of batch work.  
Do it at the same time.  
And also in energy, for example, wind turbine, you also have this maintenance.  
Do exactly the same thing.  
For accounting example, think of just that 120 bills.  
You want to have them 120 times and then just look at everyone that has not have the right answer and count them.  
And for example, say that there are 3 missing.  
And how do we code this with Python code?  
first Google ADK. We are determining like a VAT worker using an LLM agent, give us instructions.  
Then we have a mapping, which is parallel agent.  
A number of those workers actually, and then we sequentially use the mapped one and the reduced one.  
And the mapped one is all of these sub-agents, And we use a Sequential Agent, for the sub-agents for all of the map one.  
And at the end, we are using a reduced one.  
how do you do it in LangGraph?  
A copy per invoice, so return.  
In a for loop for each of them.  
And what's important, we are using send.  
So for each of them, we are producing one send or one separate send.  
And then we look at our invoice and returning any kind of finding based on that invoice. And again, the findings are annotated.  
In this way, never they're override, And the paper is LLM MapReduce: Simplified Long-Sequence Processing Using Large Language Models.  
Now we go to number 9, a debate agent, which is arguing and then judging.  
Two agents argue completely opposite side.  
And one judge checks both against evidence.  
So you have agent A and agent B and do some rounds, and then you can judge it.  
And then at the end, the judge will decide based on this debate.  
The goal of the debate agents is to remove vagueness and get clear answers.  
So for example, to avoid sending something twice, there is just one opinion, the agent says, sending twice, but here you argue, you judge, reread it, and you see, oh yeah, there are two orders, both are fine.  
in which real-world use cases do we use Debate?  
Think of investing. One agent argues buy, the other one argues sell, and then a judge will just wait and give a decision.  
In medicine, also about different diagnosis, judging, checking, giving a final result.  
Then content moderation.  
So one agent could say that a post breaks the rules, the other one says no, and the judge would decide.  
In our accounting example, one agent says it's centralized, the other one say no, this it is two different orders.  
And the judge will check their debate and will answer, actually, this is fine that there are two.  
and how do you code that?  
and the Python code for this is for Google ADK, a number of LLM agents, and those are our duplicates, our separates, and our Judge.  
And then we do a loop agent of the Duplicator and Separator, give it as a sequential.  
First one is a debate, it goes around and it just judges.  
How do you do it in LangGraph?  
So as you can see, these are the 3 that we have used here.  
Including the agents that check the facts and the one that judging it in the rounds. And we put the rounds and the judge at the end next to each other.  
Where for LangGraph you are using @messages.  
So if the sort goes to the duplicate, duplicate goes to the separate, then there is a conditional edge between separate and the duplicate, which just goes in rounds and looks at the number.  
And at the end, the judge will check and decide, and after the judge, it will go to end. So this is the way you program it in LangGraph.  
LangGraph is all about how can you explain that in nodes and edges, and Google ADK more, how can you explain that in just normal agents, loop agents, or sequential agents.  
and the paper about debate agent pattern design is encouraging divergent thinking in large language models through multi-agent debate.  
so now we can go to number 10, hierarchical, which is the teams of the team.  
So every top lead has team leads, and those team leads have workers, and it's all about delegation.  
The goal of this is to just move from high level to detailed.  
So you don't have just one boss and 20 workers, you have different levels.  
Sometimes it's good to choose the left one and sometimes the right one based on your use case. What kind of use cases are good for this?  
When there is this clear hierarchy, for example, in manufacturing.  
And in manufacturing, you get it just go the job from the lead to the next one.  
You have it also in software projects.  
It's also going from big module to a smaller one.  
And also in supply chain, I have applied AI for supply chain for many years.  
It's really top-down and hierarchical and operational.  
And you have these clean cuts between the departments.  
to make the process as efficient as possible, but also because it's very operational.  
And to show it for our example, it is accounting example.  
We are passing a job down.  
For example, if you have a finance lead, you'll have an Accounts Payable team and a Tax team.  
And if it's about the Accounts Payable, then that would be given to Ledger and the Supplier Agent.  
And in case we have a tax problem or tax question, then we would go to the Tax Team Lead.  
And how do you program it?  
Again, using LLM agent and sequential agent.  
The first one is a payable team, and it has 2 sub-agents.  
The tax team has also 2 sub-agents, VAT check and VAT report.  
And the the finance is basically our top lead, which choose sub-agents Payable and Tax team.  
So you're building it bottom up.  
And for LangGraph, you use again that command and command knows to send it to which one when you're using command and also remember it.  
So we have a finance one.  
The finance lead goes to payable for AP graph and this one for the tax graph.  
so this one is a top graph.  
The finance is a graph, but then you also defined 2 other graphs for each of these sub-departments. and the paper for hierarchical agent orchestration is "Agent Orchestra: Orchestrating Multi-Agent Intelligence with 2 Environment-Agent." or TEA protocol. again, don't forget to get your free guide with everything that I explained here, and the link is in the description where you can just download it.  
So 11 is Sequential Pipeline.  
It's some kind of fixed order.  
You go inputting step 1, step 2, step 3.  
That's something that in some use cases could be very useful.  
so what would be the goal of this step 11 is that we want actually the same steps, the same order every time.  
And we don't want it to just do different things.  
LLMs most of the time do free format because they are just reasoning.  
But if you want to do read, check, book, like in a sequential matter- so we had already the parallel one, but now we want to actually in a sequential- then you use this one.  
And when do you use it?  
For example, in a bank onboarding, you need to give your documents first, they will read your ID, then they verify it, then they open the account.  
For publishing is same.  
for my PhD book, it was about 400 plus.  
So after writing, editing, they fact-check it, they look at everything, they look at the, the formatting, and at the end they will publish it.  
So it's quite a process.  
Then we have a recruiting, the same.  
You give your resume, somebody's read it, score it, shortlisted.  
There is a lot of these sequential steps in recruiting.  
An accounting example that we are using is if we have a document, we want to extract information, get those info, and then check those info, and then report it, and we are done.  
And how do you program it in Python with Google ADK?  
again, we are using LLM Agent and Sequential Agent.  
And so the first one is extracting, validating, reporting.  
And the last one basically create a pipeline of extract, validate, and report, like I said, Sequential Agent pipeline.  
And how do you program it with LangGraph is that you start with this Sequential add, which is adding all these 3 at the same time.  
And then you add the first node, so start node and the end node, starting with the extract and ending with the report.  
And this one just print the answer of each of them when it's kind of using the streaming mode.  
And the paper for Sequential Pipeline is MetaGPT: Metaprogramming for a Multi-Agent Collaborative Framework.  
And now we are entering Tier 3, where we are discussing Iteration, Feedback, agents design pattern, and these agentic architectures are Evaluator-Optimizer, Critic-Actor, Self-Healing, and Human-in-the-Loop.  
the design pattern number 12 is Evaluator-Optimizer, which works with the Score and Improve.  
One agent writes, another scores it, and the loop runs until the score passes.  
So we have the optimizer, it writes the draft.  
Evaluator, you just score it.  
If this score is high enough, okay, we ship it.  
So the score is not high enough, you send it back to optimizer and do the same process.  
And if 3 rounds has been already used, we get back to our manual review.  
and the goal of Evaluator-Optimizer is that if we have agent, you can just say, yeah, am I good enough?  
And this is more, we loop until some kind of a score passes.  
So we know that this is actually good enough.  
We kind of determine in the Evaluator-Optimizer What is good enough?  
Where do we use that in the real-world use cases?  
In the translation. So any kind of manual, you want some kind of accuracy on it.  
In an online shop, if you have a product description.  
So we know that the when would it score high on the brand checklist.  
And in the coding, when the code improves until the test is a kind of pass.  
this is basically for use cases where measuring is easier.  
Of course, translation gonna be also difficult, but you need also some kind of label data with the human translations.  
Then we have accounting example.  
So we grade and then improve something.  
in the writer, for example, we write a report, and the grader just give it a score and get it back until it's a high score and says it's good enough.  
Python code for Evaluator-Optimizer, how do we do it for Google ADK?  
We write a custom agent.  
Before we had LLM Agent, we had Loop Agent, Parallel Agent, and Custom Agent is the one that you just customize it.  
So you're writing this stop when passed.  
We are giving that the score.  
The stop check is that one.  
So become our agent. In a Loop Agent, you say optimizer and evaluator will work with that stop check.  
And when the score is high enough, they will stop the loop.  
For LangGraph, we are using a function for evaluate, a function for route, and simply we will add a conditional edge from evaluate to that route, which will show us that each which grade or which attempts, number of attempts, we will succeed basically.  
for the paper, we have large language models as optimizer.  
This is from Google DeepMind in 2023.  
Number 13 is Critic-Actor, and it's all about verifying first.  
So we have this actor Critic.  
Any issues left, you're using that.  
Then otherwise we'll approve or we send it to human review.  
So a separate critic checks each proposal against the facts.  
Nothing is used until it passes.  
So the actor proposed a change and the critic checks it against the fact.  
That's actually the whole critic actor.  
This is basically some variation of verification.  
What we want is as a goal for critic actor, that it verifies every proposal before it is used.  
And where do you use Critic-Actor?  
In contracts, in construction, and in science writing.  
So for example, in contract, a critic lists every missing clause and the draft fixes.  
The critique will give also exactly which pieces are missing.  
In the construction, for example, it could be building a plan against safety codes.  
And in science writing, is that there is a gap between what you have written and what kind of rules are in the scientific writing.  
And for our accounting example, for example, you have an actor, which just suggests a fix.  
the Critic just lists everything which is wrong.  
I will explain that you have to fix the wrong account, and add the date.  
it does not answer it's not working, it just gives exact task that needs to be done.  
And the Python code for Critic-Actor for Google ADK works like this.  
you have a review gate, you have some approval.  
It is either approval or escalation.  
The critic is the first LLM agent asking for listing each of the issues.  
The review one will just review it, which will have a loop agent between the actor and critic as we explained it before.  
And then we have a sequential one which uses this review and the review gate, if the review is not going well, then at some point you give it to human approval.  
which is this one, human review.  
And for LangGraph, again, use command.  
Critic to-do list, if it's not in the issues, approve it.  
Otherwise, look at the attempts.  
More than 3, it goes to the human.  
Otherwise, it goes to the actor.  
And command will just send to the next one, but also update the steps, which we always use it in any kind of verification.  
And the paper for this is Critic: Large Language Models Can Self-Correct with Tool-Interactive Critiquing.  
And this one is from 2024.  
now we go to the self-healing one.  
It's repair and retry.  
When a call fails, the agent reads the error, the repairs of its input, and tries again. it's calling a tool.  
Did it work? No. Go and repair it, repair the input.  
If it's success, it will be finished.  
after using some repair I will do some manual review.  
The whole goal of self-healing is to keep running when a step fails.  
And why do we need it?  
Otherwise, it was gonna be just blind retries, and here we want some kind of smart retries.  
The whole self-healing is a smart retries.  
Where do we use it? In payments, data pipelines, and web automation.  
Payments, it's really important that we just track the right error, look at the retries very safely.  
Data pipeline, same thing.  
You want actually the agent to fix the format and then return it.  
Then we have the web automation, same thing.  
a website moves a button, so the agent reads the error.  
so if we look at our accounting example, and this is okay, fix the typo.  
And we try again. It should understand that it is actually a wrong format for our data. So then it look at the record, found it, and then fix using the capital and adding a dash.  
It's all about structural fixing, which is like fix the data, for example.  
And how do you do Python coding with the self-healing in Google ADK?  
You can use a plugin, for example, which is Reflect and Retry Tool plugin.  
Then again, using an LLM agent.  
And then give some instruction in the app.  
We will use our invoice audit, that plugin of Reflect and Retry Tool.  
And a maximum of tries.  
For LangGraph, we can use, for example, retry policy, which is also used here with a maximum of attempt.  
and the paper for this is Teaching Large Language Models for Self-Debug.  
a really good paper from Google DeepMind.  
then we have number 15, human-in-the-loop.  
So our agent needs to pause before any risky actions and wait for a person to approve it. Prepare changes, pause it, a person look at it, post it, and then stop.  
And the goal is Always to have a person when we have risky stuff, that always ask for a human in the loop.  
And where do we have it?  
Of course, we have it in banking, healthcare, and in HR.  
For example, in banking, large payments, you need to have some approval.  
Healthcare, when there is a prescription, there is some kind of sign-off, the doctor really needs to check that.  
HR, some kind of rejection.  
these are the bigger stuff.  
You need always some kind of approval.  
and for our accounting example, it could be like agent prepares some changes, it waits, a person take a look at that.  
The person could be an accountant.  
It says, yeah, this is correct.  
And this is happening when you are changing and updating the book in accounting.  
And how do you code this?  
with Google ADK. You're gonna use a function tool.  
It requires some confirmation.  
You say a human should say yes.  
Then we use an LLM agent.  
And in the instruction, you just say ask before posting.  
But in the tools, we also give these post adjustments with the function tools.  
and for the LangGraph, for human-in-the-loop, first we have this approval function with the interrupt and command.  
We add it to our graph and then compile the graph.  
And this way we can simulate this one.  
for the paper, this Magentic-UI: human-in-the-loop agentic system.  
It's from Microsoft. It's really a good read.  
So don't forget to get everything in this presentation from the free guide.  
and now that you know all of these 15 agentic AI design patterns, I have 2 videos where you can build one with 9 of them and the other one is 6 end-to-end projects. One is an accounting and tax with the code, and the other one is a complete LinkedIn marketing with UI and everything.  
so watch the video about 9 patterns first, and I see you there.

Imagine you could look at the Any AI agent project idea and know exactly how to turn it into production AI agents You know which engineering components you need and why, no matters how many new AI tools and frameworks are introduced this week alone This is what I want to teach you in this video I will build one production agent system from the ground up through twelve layers of AI engineering So by the end, you can build production AI agents for any industry experience the joy of creating something that adds real world value If you're new, I'm Maryam, PhD in AI.  
With been twenty plus years hands on experience across many industries, built 400+ hundred plus production agents And nowadays through my agent mastery program, I teach thousands to build production AI agents So this is the system we are gonna build with all of the twelve layers.  
It's a complete railway system Imagine it's eight fifteen in the morning, it's rush hours, then one of the switches of the railway just fails.  
And then you have eighteen trains that are coming in the next hour Now the railroad controller needs to answer all of these questions like, what happened?  
Why did it happen what could happen next And then what action should the controller, consider?  
So if our agent system's gonna help that railway, controller needs to answer all of these questions To give you an impression, this is the railway here in the Netherlands.  
You can see how busy it is, and how one decision can be disastrous for the life of the passengers, but also for, the assets And how it can collapse the network of the trains For your information, a switch is deciding which track a train need to take In our example, most

important thing, can we trust that suggestion that we get We start our project with creating all of these flags for each engineering layer And if we turn it to true, that engineer layer will turn on And I will show you the result in this, Gradio dashboard our code base look like this These are the agents we are gonna build, the engineering layers tools workflows UI We're gonna use Langgraph and PyDantic for our AI agents These are our twelve AI engineering layers by the way, everything in this video is in the AI engineering guide plus skills, projects, and resources, and Githubs So downloaded from the description already forty six thousand people have downloaded By the way, we don't forget to download a engineering guide where you also find For clarity, this is what I mean when I say shipping to production It means that Is your AI agent A responsible AI agent can survive the reality, can protect people when they are trying to deliver on the promise that they are doing So it's not just functional but it is in connection with the real world and will deliver when the data is messy, when the problems are vague, when the people's life matters So layer one You can be on the flawless agent that solves the wrong problem, or make decision that was never meant to make Layer One is about understanding a business.  
In this case, Utrecht Centraal which is this city next to Amsterdam, here in the Netherlands, is one of the major cities.  
If something happens there in the railway, you have very big trouble in the country And now this switch Has been closed, and it has been added to the bulletin folder, which is like the maintenance manual Because it just rejected the safety check.  
So, actually it is closed. But our AI, which is doesn't understand, that's the manual , and it needs to go ahead and check for each of these closures When you are asking, can we reopen the fast line at nine We say, yeah, we can reopen that switch So in the code basically if we do not determine that, we would go ahead and authorize it.  
Where in practice what we want is to read the request look at our written rules frame the answer based on those, permissions and then we can answer is it safe to be opening or not And in the code we want to have this contract where we say the controller has the call and not a agent So a agent is always recommending in our dashboard layer one we run the agent The answer is a permission And when we are switching the layer of business understanding and we run it again you can see that the answer became a suggestion So if I show you the before and after you can see that suggestion was yes, here no and we have some written rules for suggest, ask, or escalate And here we are basically working with only recommendation And, as I said, this is how we fixed it in in the code Layer two is about data understanding So if you look at that fast line that has been closed and looking at the data at eight one everything was normal At eight twelve we had that problem already.  
So the position is unknown. What we know about data is that every time something happened a new record will be added And our agent is assuming that it can pick up just one

record and data has been updated in that record, which is not the reality of data engineering as we know So in reality, that line is closed.  
But looking at the code the agent just go ahead and look at the receive time and we'll permit it What we want is that it will see All of the recordings, in this case, two of them then we look at the current state look at if it.  
Data is old validate that candidate And then we'll just show the solution So in the code, we will have these observation and freshness checks before we recommend something In our dashboard , we go to layer two run the agent First, we can see it's using the old data You're switching the layer of data understanding.  
We run it again and now we can see that it's using the last record So comparing before and after first is passed and then is not switching because it's not safe And as I said a solution for this specific case is to have that freshness But in general, you want to consult your data engineers, and always make sure that your AI agents and your data engineers are aligned when it comes to your data Layer three So what if you have a database, it says something, and you have some documents somewhere else, it says another Does your AI agents actually know which one is which and which knowledge needs to be prioritized This is knowledge engineering So if we have a bulletin about maintenance.  
and when those maintenance are showing serious damages, they will also stop the train.  
So it's not only the switches the online database, but it's also somewhere else in another document in our maintenance manual saying there is something wrong with that track but the AI agent just opens that database and look at it and say, it's in normal.  
for our knowledge engineering We want to search also other streams of data which are important for knowledge.  
It could be documents in this case, and looking at our bulletins and find the right candidate And again, validate and show that, okay, this is the fast line close.  
We are gonna go to a slow line And the way we do it We look at how valid it is.  
We look at our documents and our revisions when they are happening in another document on our dashboard the third one.  
We run the agent We can see there is no bulletin or maintenance manual received Switch the Layer of knowledge engineering and we run it again And now you can see all of the revisions are there And comparing before and after it says that bulletin forbid it So it knows actually that maintenance manual needs also to be taken into account So for you, if you have a online database working with the SQL, you have another retrieval augmented generation and rag one with all of the information because it has all of the manuals You need to know that all of those needs to be combined for the knowledge engineering So as I said, in this part of the code, add all of the streams of the code which are important for the decision of the AI agent Layer four Using the most powerful LLM for everything is not the best choice.  
We need to choose the right model for the right task We are now talking about model engineering So imagine that some millions of messages will be sent to an AI agent in such a system, like in the Hathaway system, but let's take a look at twelve of them Here is on dashboard layer four run……And these are our twelve messages and all of them, we are sending it to large language model If we switch on the model engineering and we run it again we are sending eight of them to a simple reader two of them to a small reader, and only two of them to a large model And if we compare the before and after we can see that this is the cost for just twelve messages about one sixth of that when we are fixing the after one.  
So you can imagine when you're talking about millions of messages then we have such big difference And in our code just sending to a large language model versus Finding the right tier , and just redirecting it I hear always, Claude Fable five point two is here, GPT Astra six is here.  
All of these, models are amazing most of the time in real world, like in railway or medical, you don't need them You will need some models which are specialized And this guy have LLM Models most of the time you can find in hugging phase.  
And if you check their models, So you can find a lot of specialized model here at Hugging Face for no cost have downloaded By the way, we don't forget to download a engineering guide where you also find the GitHub and projects and the skills layer five We know that context windows nowadays can hold one million token and more But still the question is, can our agent find the right content from pages when you try to download a few hundred pages This is context engineering Imagine we have a document.

  
It's at page One hundred forty three it says that the switch one zero six is partly broken.  
There is no movement on SO five But because AI hasn't find that page, we just offer that s o five And the reason in our code you're just kind of dumping the whole document where if you have a manual of two hundred pages, what you could do is assemble context.  
It's like those marketing funnels. You need to also funnel your pages The one that are really are relevant to what you are trying to achieve And that's how you help your agent to find the right context On our dashboard we are now in the phase two, building intelligence.  
We go to five running the agent We can see because that page is not found it just offers SO five switch on the context engineering we run it again and now we can see That switch is not offered Comparing before and after rule has been seen and it knows that the bulletin forfeited So on the code everything versus we rank and find the relevance pages.  
Of course, we have to find…and define the relevance but that's actually the whole context engineering I have a complete video on all of the methods of context engineering but use those methods and a lot of common sense in this, layer to find the right context.  
Dumping everything to context window because it's possible is not a good strategy Layer six. So if two system describe the same thing differently, your agent may understand both of them.  
But the question is, does it understand semantically how close they are, that they are, for example, identical This is the Layer of semantic engineering.  
We are still in building intelligence phase So imagine that we have an incident desk, it says Utrecht w, which is Wissel, which is for switch, it's all Dutch.  
Then we have switch monitor, it says SW for switch one zero four.  
And then we have in Bulletin, which is completely in Dutch, it says whistle for, Lunete, which is a place this close, to Utrecht.  
So all of them basically are the same if you understand the semantic But for our AI agent, it just understand what they're saying, but doesn't understand the closeness of these And it cause us problem if we go our dashboard to to the semantic engineering run our agent, the first thing that we see is that it just found all of them.  
They are different And we switch that layer of semantic engineering.  
We run it again Now it just understand that they are matching those So let's take a look at the before and after It doesn't know there is no link between them.  
When here, it understand actually the the differences Now it understand that it's eighteen, and before it was just zero For everybody that has done natural language processing before LLMs , they know that how painful it was to, show that these two words are close to each other.  
Semantic engineering has became way more, easier with large language models.  
Still, it's really important that you just spend time on that layer, and know that, for example, in a medical, or in legal, what words are exactly important And as you can see this is still in the kind of pre processing information that we give to our agent so pay a lot of attention to semantic engineering Layer seven…So if one agent do everything, and miss one critical check it's not very desirable for us.  
But when we are splitting the work between different agents We should make sure that they are not losing information when they handing it to each other This is where we are doing AI agent engineering, orchestration of our agents so around the Utrecht, we look at the slow line and fast line.  
The maintenance crew know that the slow line is now in maintenance between eight and eleven But our AI agent doesn't know that Before the chain were kind of all tasks of one agent But if we do that multi agent orchestration, what we do is first, let's analyze an incident, look at and the network impact with a separate agent, then another agent will look at the maintenance, then we are, having an agent for planning And all of those agents will give us a solution to the problem Going our dashboard, number seven agent engineering.  
We run the agent and we can see that the crew schedule has never checked Switch the layer run it again and now it uses that specialist agent So comparing before and after here we had just one general agent, After we have analyst impact maintenance and planner it take more time but the answer is more correct And in the code just one general agent versus handing off between the agents I have so many videos on, multi agent orchestration Two of them are about Google ADK doing different orchestration, about fifteen different types of orchestration.  
I encourage you to check out that to know exactly what kind of orchestration you can do which completely suits your use case Layer eight. So we always want agents that detect their own mistake, but can they also recover from those mistake This is the famous loop engineering.  
Up to now, phase one and phase two, we were understanding what's happening, what kind of data or business or knowledge we have, then we were building that intelligence.  
We are are now having those AI agents.  
But now we are gonna make them robust and reliable And loop engineering is something that has been mentioned the last time really often, and you may ask, loops, they exist forever.  
What do you mean That's absolutely correct, but…now it's about thinking what should be inside those loops.  
Let me show you So in our example of the train imagine, controller give just proposals, will ask I want the Fastrack VR s four.  
And line graph would have this loop limit, will have twenty five steps We'll just receive the question and will, answer differently, but at the same time, exactly the same in reality, we have that So four closed, the fast line closed And if you look at our code, it will get stuck in a loop just looking at the history but not doing anything useful with it In practice, what we want is to have some kind of proposal tracing data to see if that proposal is valid then propose something new based on those information and then solve the problem On our dashboard, if you go to layer eight run the agent So we can see that answer the whole time just repeating itself Yeah.  
In a loop, but not very useful We switch the layer run it again Now in the loop, you're doing something useful So comparing before and after it's just the same answer.  
And here, you will find an alternative I will ask for a human in the loop for answer I also have a very detailed video on loop engineering.  
So watch that one for, to know exactly how to do loop engineering But in one sentence, it's just the logic that you're gonna put for your loops to improve inside that loop And, of course , give better answer to our agent Layer nine.  
Everybody in machine learning recognize this. We say, we have ninety five percent success But, what are those five percent?  
Maybe they are the most important cases. Are they failing So this is the evaluation.  
And as we know evaluation, evaluation, evaluation. Without evaluation, your system cannot exist because we do not know how good or bad is the system as I said, very often, this separates a real production from, a demo don't just test one thing, For example, go ahead and do eighteen times the test.  
If you go to our dashboard to layer nine evaluation running the AI agent you can see you have just one answer Switch on the layer run the agent again and now Eighteen cases has been test Compare before and after here is one out of one, and now we know eight out of eighteen has been passed.  
That's the difference. And if you look at the test suite, we run that.  
We know exactly what has been passed and what has been failed with the information, what exactly has been the problem for those, eighteen.  
twelve and here, eighteen And this helps us also to improve for the next step.  
So evaluation and loop engineering together can, become a really good machine I have Agent Evals, In so many videos.  
I have an insurance video with seventy two evaluation measures.  
Maybe just watch that one if you want to get, some sense of what kind of evaluation you can use And the code is just not using evaluation or using all of those cases, using those results to improve Layer…ten So now we know about failures and then just following those failures.  
But imagine your agent works one time and doesn't work the other time.  
So you want to reproduce that failure because you don't want it to work three times out of ten and fail, but you have no idea why does it fail And that's harness engineering.  
Harness is an environment where you can experiment with your agent track, and trace it, and know exactly why that agent has done something Harnesses engineering is like finding that magic potion, If you you build like a cream or a magic potion, you want to know exactly what kind of ingredients you have chosen, what kind of parameters you have chosen.  
Again, from machine learning, world when we were experimenting with hyperparameters like a thousand experiments, we wanted to know which experiment ends to be like the highest performance.  
That's actually our harness engineering So back to our train, we have two versions and some suggestions into, time stamp The bad thing would be to just change that version, and then agent would get the new one.  
But how do we know exactly what happens? We want to record every run, explain what's.  
Has been changed, what's the difference then run experiment again, and then, replay that run.  
So it's just having this controlled environment for experimenting and also to get back to those experiments and know exactly what happened On our dashboard if I go to layer two ten, which is harness engineering This is when you just do two runs, nothing replaced, and then you have two runs and experiment and you have everything Let's take a look at before and after No test, and here we have options a and b here we can do a replay of run A, exactly identical on behalf exact condition that has happened So again harness engineering in one word is to keep track and trace of everything that you are doing so you can reproduce it, and you can improve your, AI agent.  
And it's about AI agent itself Also watch my video on harness engineering To get all of the details on this one Layer eleven…So imagine your API is doing its job Getting back with success.  
But what if the data that is returned is already thirty minutes old We are talking about the infrastructure engineering After making your agent reliable at this layer We now go to operate and evolve Infrastructure is when you are having your AI agent in production you say it's safe for people to use, but you want also to monitor it and have this infrastructure about it to know that it's gonna still work the way that you want it And that's when you interact with your own internal system, for example Looking at our train imagine you have an attempt, it's rejected.  
The second attempt, it is accepted The first one, a time out.  
The second one, it says success, but it's basically old copy of, for example, seven fifty.  
In this case something happened after eight So in reality, again, it's closed when our code is not dealing with that.  
What we want, we want to call the policy We look at our attempts All the online attempts has failed, and do not pass that old data to our, AI agent on our dashboard, we go to eleven, infrastructure engineering We run our agent All the information, switch the layer true Run it again.  
And now we can see that these old information has been cached The retries has been checked and nothing has been offered because the data is not there.  
So comparing before and after here we get an old copy, and here is none And the way we resolve it in the code is There is a time out, there is a fail And we look at the age in our policy we give some kind of minimum age, it could be, you say, it should be at least ten minutes old This is a lot of us kind of IT structure.  
all of your system and processes. Now we hold Layer twelve So if your AI agent making the same mistakes so you're getting all of these feedback and evaluations And you're completely ignoring and not using it Where there is a lot of golden information underneath those, feedback We are talking about continual learning everything you gather in this stage of engineering reliability can help you also to keep an eye On the system on a higher level So in our case for example, in our Train, we have feedback, like twelve entries five of them say exactly the same thing, like same kind of mistake.  
So it's kind of pattern Continual learning is pattern recognition our dashboard, we go to continue learning Run the agent We just have the feedback We switch the layer on Run it again Now we can find a recurring problem to act on So if we are comparing before and after before is just twelve things stored After that, we are sorting, and we're looking at information and patterns inside them And this is actually where we are If you go to those learning, we can see we are sorting, clustering it in a group, finding outliers with machine learning, different methods.  
We can see that there are too many trains for the Track Didn't know a switch nickname.  
Answer, too slow. Good suggestion. this one is, appraise, since nothing to change.  
But there are three of them you can, take a look at and just kind of learn from them And then we are running a learning cycle And then we can then improve those unsafe candidate.  
when you are learning From all of these patterns instead of just having, eight out of eighteen we now have eighteen out of eighteen pass Because we have learned from all of those patterns I have a detailed, video on continual learning.  
I showed with, isolation forest from machine learning, working on wind turbines in Renewal energy Really good video to, grasp the, continued learning don't forget to grab the AI engineer guide from the description with all of the projects and Githubs And now that you know how to build these Go ahead and build the production agents with these twelve layers using these very unique projects that I explained in this video I see you there…